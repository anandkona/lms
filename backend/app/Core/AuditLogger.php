<?php
declare(strict_types=1);

namespace App\Core;

final class AuditLogger
{
    private const SENSITIVE_KEYS = ['password', 'password_hash', 'token', 'secret', 'csrf_token'];

    public static function log(
        string $actionType,
        ?string $targetTable = null,
        ?int $targetRecordId = null,
        array $metadata = [],
        ?int $collegeIdOverride = null
    ): void {
        $sanitized = self::sanitize($metadata);
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'INSERT INTO audit_logs (college_id, actor_user_id, action_type, target_table, target_record_id, metadata_json, ip_address)
             VALUES (:cid, :uid, :act, :tbl, :rid, :meta, :ip)'
        );
        $stmt->execute([
            'cid' => $collegeIdOverride ?? TenantContext::collegeId(),
            'uid' => TenantContext::userId(),
            'act' => $actionType,
            'tbl' => $targetTable,
            'rid' => $targetRecordId,
            'meta' => $sanitized !== [] ? json_encode($sanitized, JSON_UNESCAPED_UNICODE) : null,
            'ip' => $_SERVER['REMOTE_ADDR'] ?? null,
        ]);
    }

    private static function sanitize(array $data): array
    {
        $out = [];
        foreach ($data as $k => $v) {
            if (in_array(strtolower((string)$k), self::SENSITIVE_KEYS, true)) {
                $out[$k] = '[REDACTED]';
            } elseif (is_array($v)) {
                $out[$k] = self::sanitize($v);
            } else {
                $out[$k] = $v;
            }
        }
        return $out;
    }
}
