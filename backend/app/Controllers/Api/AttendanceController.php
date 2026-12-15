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

        (new AttendanceRepository())->mark($sessionId, $studentId, $status, (int)TenantContext::userId());
        Response::json(['ok' => true]);
    }

    public function sessionAttendance(Request $request, array $params): never
    {
        $sessionId = (int)($params['id'] ?? 0);
        Response::json(['ok' => true, 'data' => (new AttendanceRepository())->listBySession($sessionId)]);
    }
}
