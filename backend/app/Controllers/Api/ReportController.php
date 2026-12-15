<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class ReportController
{
    public function collegeSummary(Request $request): never
    {
        $cid = TenantContext::requireCollegeId();
        $pdo = Database::connection();

        $students = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE college_id = {$cid} AND user_type = 'student' AND deleted_at IS NULL")->fetchColumn();
        $faculty = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE college_id = {$cid} AND user_type = 'faculty' AND deleted_at IS NULL")->fetchColumn();
        $courses = (int)$pdo->query("SELECT COUNT(*) FROM courses WHERE college_id = {$cid} AND deleted_at IS NULL")->fetchColumn();
        $assessments = (int)$pdo->query("SELECT COUNT(*) FROM assessments WHERE college_id = {$cid} AND deleted_at IS NULL")->fetchColumn();

        Response::json([
            'ok' => true,
            'data' => [
                'students' => $students,
                'faculty' => $faculty,
                'courses' => $courses,
                'assessments' => $assessments,
            ],
        ]);
    }
}
