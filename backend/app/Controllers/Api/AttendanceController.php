<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;
use App\Repositories\AttendanceRepository;

final class AttendanceController
{
    public function markAttendance(Request $request): never
    {
        $sessionId = (int)$request->input('session_id', 0);
        $studentId = (int)$request->input('student_id', 0);
        $status = (string)$request->input('status', '');

        if ($sessionId <= 0 || $studentId <= 0 || !in_array($status, ['present', 'absent', 'late', 'leave'], true)) {
            Response::error('session_id, student_id, and valid status are required', 422);
        }

        if (\App\Services\FacultyScope::applies()) { // a trainer marks only their own classes, and only students of that class's batch
            if (!\App\Services\FacultyScope::ownsSession($sessionId)) {
                Response::error('You can only mark attendance for your own classes', 403);
            }
            $st = \App\Core\Database::connection()->prepare('SELECT 1 FROM class_sessions s JOIN users u ON u.batch_id = s.batch_id WHERE s.id = :s AND u.id = :u AND u.user_type = \'student\' AND s.college_id = :c');
            $st->execute(['s' => $sessionId, 'u' => $studentId, 'c' => TenantContext::requireCollegeId()]);
            if (!$st->fetchColumn()) {
                Response::error('This student is not in the batch of that class', 422);
            }
        }
        (new AttendanceRepository())->mark($sessionId, $studentId, $status, (int)TenantContext::userId());
        Response::json(['ok' => true]);
    }

    public function sessionAttendance(Request $request, array $params): never
    {
        $sessionId = (int)($params['id'] ?? 0);
        if (\App\Services\FacultyScope::applies() && !\App\Services\FacultyScope::ownsSession($sessionId)) {
            Response::error('You can only see the register of your own classes', 403);
        }
        Response::json(['ok' => true, 'data' => (new AttendanceRepository())->listBySession($sessionId)]);
    }
}
