<?php
declare(strict_types=1);

namespace App\Core;

use PDO;
use RuntimeException;

final class QuotaGuard
{
    private const COLUMN_MAP = [
        'student' => 'max_students',
        'faculty' => 'max_faculty',
        'college_admin' => 'max_admins',
    ];

    /**
     * Must be called inside Database::transaction().
     */
    public static function assertAvailable(PDO $pdo, int $collegeId, string $userType, int $requested = 1): void
    {
        if (!isset(self::COLUMN_MAP[$userType])) {
            return;
        }
        $col = self::COLUMN_MAP[$userType];

        $stmt = $pdo->prepare("SELECT {$col} AS allowed FROM license_quotas WHERE college_id = :cid FOR UPDATE");
        $stmt->execute(['cid' => $collegeId]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('License quota record not found for college');
        }
        $allowed = (int)$row['allowed'];

        $cntStmt = $pdo->prepare(
            "SELECT COUNT(*) AS cnt FROM users WHERE college_id = :cid AND user_type = :ut AND status = 'active' AND deleted_at IS NULL"
        );
        $cntStmt->execute(['cid' => $collegeId, 'ut' => $userType]);
        $current = (int)$cntStmt->fetchColumn();

        if ($current + $requested > $allowed) {
            throw new RuntimeException("Quota exceeded for {$userType}: {$current}/{$allowed} used, requested {$requested}");
        }
    }
}
