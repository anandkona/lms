<?php
declare(strict_types=1);

namespace App\Controllers\Api;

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
}
