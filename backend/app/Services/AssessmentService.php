<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\AuditLogger;
use App\Core\Database;
use App\Core\TenantContext;
use PDO;

final class AssessmentService
{
    public function releaseResults(int $assessmentId): void
    {
        $collegeId = TenantContext::requireCollegeId();
        $actorId = (int)TenantContext::userId();

        Database::transaction(function (PDO $pdo) use ($collegeId, $assessmentId, $actorId): void {
            $stmt = $pdo->prepare(
                'INSERT INTO result_releases (college_id, assessment_id, released_by)
                 VALUES (:cid, :aid, :rb)
                 ON CONFLICT (college_id, assessment_id)
                 DO UPDATE SET released_by = EXCLUDED.released_by, released_at = CURRENT_TIMESTAMP'
            );
            $stmt->execute(['cid' => $collegeId, 'aid' => $assessmentId, 'rb' => $actorId]);

            $uStmt = $pdo->prepare(
                'UPDATE results SET is_released = TRUE WHERE college_id = :cid AND assessment_id = :aid'
            );
            $uStmt->execute(['cid' => $collegeId, 'aid' => $assessmentId]);

            AuditLogger::log('results.released', 'assessments', $assessmentId);
        });
    }
}
