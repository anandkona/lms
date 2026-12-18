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

        if (\App\Services\FacultyScope::applies()) { // a trainer's summary counts only their own students, courses and exams
            $me = (int)TenantContext::userId();
            $n = function (string $sql) use ($pdo, $cid, $me): int { $st = $pdo->prepare($sql); $st->execute(['cid' => $cid, 'me' => $me]); return (int)$st->fetchColumn(); };
            Response::json(['ok' => true, 'data' => [
                'students' => $n('SELECT COUNT(*) FROM (' . \App\Services\FacultyScope::STUDENTS . ') t'),
                'faculty' => 1,
                'courses' => $n('SELECT COUNT(*) FROM (' . \App\Services\FacultyScope::COURSES . ') t'),
                'assessments' => $n('SELECT COUNT(*) FROM assessments WHERE college_id = :cid AND deleted_at IS NULL AND (created_by = :me OR course_id IN (' . \App\Services\FacultyScope::COURSES . '))'),
            ]]);
        }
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
