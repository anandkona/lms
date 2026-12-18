<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Auth;
use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class FileController
{
    public function downloadMaterial(Request $request, array $params): never
    {
        $id = (int)($params['id'] ?? 0);
        $collegeId = TenantContext::requireCollegeId();

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT title, file_path FROM materials WHERE id = :id AND college_id = :cid AND deleted_at IS NULL LIMIT 1');
        $stmt->execute(['id' => $id, 'cid' => $collegeId]);
        $mat = $stmt->fetch();

        if (!$mat || empty($mat['file_path'])) {
            Response::error('Material not found', 404);
        }

        $storage = require dirname(__DIR__, 3) . '/config/storage.php';
        $absPath = realpath($storage['materials'] . '/' . ltrim((string)$mat['file_path'], '/'));
        $baseDir = realpath($storage['materials']);

        if (!$absPath || !$baseDir || !str_starts_with($absPath, $baseDir)) {
            Response::error('Invalid file path', 403);
        }

        Response::file($absPath, (string)$mat['title']);
    }

    /** allowed lesson files: extension => [lesson type, MIME type, magic bytes the file must start with] */
    private const FILES = [
        'pdf' => ['pdf', 'application/pdf', '%PDF-'],
        'ppt' => ['ppt', 'application/vnd.ms-powerpoint', "\xD0\xCF\x11\xE0"],
        'pptx' => ['ppt', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'PK'],
        'doc' => ['docx', 'application/msword', "\xD0\xCF\x11\xE0"],
        'docx' => ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'PK'],
        'xls' => ['sheet', 'application/vnd.ms-excel', "\xD0\xCF\x11\xE0"],
        'xlsx' => ['sheet', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'PK'],
    ];
    private const MAX_BYTES = 20 * 1024 * 1024;

    /** POST /api/materials (multipart: file, optional course_id): staff upload a lesson file; returns its id */
    public function uploadMaterial(Request $request, array $params): never
    {
        $collegeId = TenantContext::requireCollegeId();
        $me = Auth::user() ?? Response::error('Unauthenticated', 401);
        $f = $_FILES['file'] ?? null;
        if (!is_array($f) || ($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file((string)$f['tmp_name'])) {
            $big = is_array($f) && in_array($f['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
            Response::error($big ? 'The file is too large (most 20 MB)' : 'No file was received', 422);
        }
        if ((int)$f['size'] > self::MAX_BYTES || (int)$f['size'] < 1) {
            Response::error('The file must be between 1 byte and 20 MB', 422);
        }
        $original = trim(preg_replace('/[\x00-\x1F\x7F\/\\\\]+/', ' ', basename((string)$f['name'])));
        $ext = strtolower(pathinfo($original, PATHINFO_EXTENSION));
        if (!isset(self::FILES[$ext])) {
            Response::error('Upload a PDF, PowerPoint, Word or Excel file (.pdf .ppt .pptx .doc .docx .xls .xlsx)', 422);
        }
        $head = (string)file_get_contents((string)$f['tmp_name'], false, null, 0, 8);
        if (!str_starts_with($head, self::FILES[$ext][2])) {
            Response::error("This file is not a real .$ext file", 422);
        }
        if ($me['user_type'] === 'faculty' && !empty($request->input('course_id'))) { // a trainer may only add files to their own courses
            $st = Database::connection()->prepare('SELECT 1 FROM courses WHERE id = :id AND college_id = :c AND faculty_id = :me AND deleted_at IS NULL');
            $st->execute(['id' => (int)$request->input('course_id'), 'c' => $collegeId, 'me' => $me['id']]);
            if (!$st->fetchColumn()) {
                Response::error('You can only add files to courses you teach', 403);
            }
        }
        $storage = require dirname(__DIR__, 3) . '/config/storage.php';
        $dir = $storage['materials'] . '/' . $collegeId;
        if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
            Response::error('The file store is not writable', 500);
        }
        $stored = bin2hex(random_bytes(16)) . '.' . $ext; // the original name is kept only as the title, never in a path
        if (!move_uploaded_file((string)$f['tmp_name'], "$dir/$stored")) {
            Response::error('The file could not be saved', 500);
        }
        $st = Database::connection()->prepare('INSERT INTO materials (college_id, title, material_type, file_path, created_by) VALUES (:c, :t, :m, :p, :u) RETURNING id');
        $st->execute(['c' => $collegeId, 't' => mb_substr($original, 0, 190), 'm' => self::FILES[$ext][0], 'p' => "$collegeId/$stored", 'u' => $me['id']]);
        Response::json(['ok' => true, 'material' => ['id' => (int)$st->fetchColumn(), 'file_name' => mb_substr($original, 0, 190), 'type' => self::FILES[$ext][0], 'size' => (int)$f['size']]]);
    }

    /** GET /api/materials/{id}/view[?download=1]: PDFs open inline, other files download. Students only get files of courses given to their batch. */
    public function viewMaterial(Request $request, array $params): never
    {
        $id = (int)($params['id'] ?? 0);
        $collegeId = TenantContext::requireCollegeId();
        $me = Auth::user() ?? Response::error('Unauthenticated', 401);
        $pdo = Database::connection();
        $st = $pdo->prepare('SELECT title, file_path FROM materials WHERE id = :id AND college_id = :c AND deleted_at IS NULL LIMIT 1');
        $st->execute(['id' => $id, 'c' => $collegeId]);
        $mat = $st->fetch();
        if (!$mat || empty($mat['file_path'])) {
            Response::error('File not found', 404);
        }
        if ($me['user_type'] === 'student') {
            $q = $pdo->prepare("SELECT 1 FROM users u JOIN batch_courses bc ON bc.batch_id = u.batch_id AND bc.college_id = u.college_id
                JOIN courses c ON c.id = bc.course_id AND c.college_id = u.college_id AND c.deleted_at IS NULL
                WHERE u.id = :me AND c.subjects::text ~ :re LIMIT 1");
            $q->execute(['me' => $me['id'], 're' => '\"material_id\"\\s*:\\s*' . $id . '([^0-9]|$)']);
            if (!$q->fetchColumn()) {
                Response::error('This file is not part of your courses', 403);
            }
        }
        $storage = require dirname(__DIR__, 3) . '/config/storage.php';
        $base = realpath($storage['materials']);
        $abs = realpath($storage['materials'] . '/' . ltrim((string)$mat['file_path'], '/'));
        if (!$base || !$abs || !str_starts_with($abs, $base . DIRECTORY_SEPARATOR) || !is_file($abs)) {
            Response::error('File not found', 404);
        }
        $ext = strtolower(pathinfo($abs, PATHINFO_EXTENSION));
        $info = self::FILES[$ext] ?? null;
        if (!$info) {
            Response::error('Unsupported file', 415);
        }
        $inline = $ext === 'pdf' && $request->input('download') === null;
        $name = preg_replace('/[^A-Za-z0-9._ -]+/', '_', (string)$mat['title']);
        header('Content-Type: ' . $info[1]);
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, max-age=300');
        header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . '; filename="' . $name . '"');
        header('Content-Length: ' . filesize($abs));
        readfile($abs);
        exit;
    }
}
