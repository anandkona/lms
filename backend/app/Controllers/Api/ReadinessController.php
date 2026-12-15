<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class ReadinessController
{
    public function myReadiness(Request $request): never
    {
        $stmt = Database::connection()->prepare(
            'SELECT * FROM readiness_scores WHERE college_id = :cid AND student_id = :sid LIMIT 1'
        );
        $stmt->execute(['cid' => TenantContext::requireCollegeId(), 'sid' => (int)TenantContext::userId()]);
        Response::json(['ok' => true, 'data' => $stmt->fetch() ?: null]);
    }

    public function saveResume(Request $request): never
    {
        $resumeJson = json_encode($request->body, JSON_UNESCAPED_UNICODE);
        $stmt = Database::connection()->prepare(
            'INSERT INTO resumes (college_id, student_id, resume_json)
             VALUES (:cid, :sid, :rj)
             ON CONFLICT (college_id, student_id)
             DO UPDATE SET resume_json = EXCLUDED.resume_json, updated_at = CURRENT_TIMESTAMP'
        );
        $stmt->execute([
            'cid' => TenantContext::requireCollegeId(),
            'sid' => (int)TenantContext::userId(),
            'rj' => $resumeJson,
        ]);
        Response::json(['ok' => true]);
    }
}
