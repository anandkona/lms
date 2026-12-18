<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class AssignmentController
{
    public function listAssignments(Request $request): never
    {
        if (\App\Services\FacultyScope::applies()) { // a trainer sees only the assignments they gave or that belong to their courses
            $stmt = Database::connection()->prepare('SELECT * FROM assignments WHERE college_id = :cid AND (created_by = :me OR course_id IN (' . \App\Services\FacultyScope::COURSES . ')) ORDER BY id DESC');
            $stmt->execute(['cid' => TenantContext::requireCollegeId(), 'me' => (int)TenantContext::userId()]);
            Response::json(['ok' => true, 'data' => $stmt->fetchAll()]);
        }
        $stmt = Database::connection()->prepare('SELECT * FROM assignments WHERE college_id = :cid ORDER BY id DESC');
        $stmt->execute(['cid' => TenantContext::requireCollegeId()]);
        Response::json(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    public function createAssignment(Request $request): never
    {
        $courseId = (int)$request->input('course_id', 0);
        $title = trim((string)$request->input('title', ''));
        $dueAt = (string)$request->input('due_at', '');
        if ($courseId <= 0 || $title === '' || $dueAt === '') {
            Response::error('course_id, title, and due_at are required', 422);
        }

        $stmt = Database::connection()->prepare(
            'INSERT INTO assignments (college_id, course_id, title, instructions, due_at, created_by)
             VALUES (:cid, :course_id, :title, :inst, :due, :cb) RETURNING id'
        );
        $stmt->execute([
            'cid' => TenantContext::requireCollegeId(),
            'course_id' => $courseId,
            'title' => $title,
            'inst' => $request->input('instructions'),
            'due' => $dueAt,
            'cb' => (int)TenantContext::userId(),
        ]);
        Response::json(['ok' => true, 'id' => (int)$stmt->fetchColumn()], 201);
    }

    public function submitAssignment(Request $request, array $params): never
    {
        $assignmentId = (int)($params['id'] ?? 0);
        $stmt = Database::connection()->prepare(
            'INSERT INTO assignment_submissions (college_id, assignment_id, student_id, submission_text, submission_url)
             VALUES (:cid, :aid, :sid, :txt, :url) RETURNING id'
        );
        $stmt->execute([
            'cid' => TenantContext::requireCollegeId(),
            'aid' => $assignmentId,
            'sid' => (int)TenantContext::userId(),
            'txt' => $request->input('submission_text'),
            'url' => $request->input('submission_url'),
        ]);
        Response::json(['ok' => true, 'id' => (int)$stmt->fetchColumn()], 201);
    }
}
