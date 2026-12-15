<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\AuditLogger;
use App\Core\Database;
use App\Core\TenantContext;
use PDO;

final class CollegeService
{
    public function onboard(array $data): array
    {
        return Database::transaction(function (PDO $pdo) use ($data): array {
            $actorId = TenantContext::userId();

            $stmt = $pdo->prepare(
                'INSERT INTO colleges (code, name, domain, email, phone, address, created_by)
                 VALUES (:code, :name, :domain, :email, :phone, :addr, :cb) RETURNING id'
            );
            $stmt->execute([
                'code' => $data['code'],
                'name' => $data['name'],
                'domain' => $data['domain'] ?? null,
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'addr' => $data['address'] ?? null,
                'cb' => $actorId,
            ]);
            $collegeId = (int)$stmt->fetchColumn();

            $qStmt = $pdo->prepare(
                'INSERT INTO license_quotas (college_id, max_students, max_faculty, max_admins, created_by)
                 VALUES (:cid, :ms, :mf, :ma, :cb)'
            );
            $qStmt->execute([
                'cid' => $collegeId,
                'ms' => (int)($data['max_students'] ?? 500),
                'mf' => (int)($data['max_faculty'] ?? 50),
                'ma' => (int)($data['max_admins'] ?? 5),
                'cb' => $actorId,
            ]);

            $sStmt = $pdo->prepare(
                'INSERT INTO subscriptions (college_id, plan_id, starts_at, ends_at, status, created_by)
                 VALUES (:cid, :pid, :sa, :ea, :st, :cb)'
            );
            $sStmt->execute([
                'cid' => $collegeId,
                'pid' => (int)($data['plan_id'] ?? 1),
                'sa' => $data['starts_at'] ?? date('Y-m-d'),
                'ea' => $data['ends_at'] ?? date('Y-m-d', strtotime('+1 year')),
                'st' => 'active',
                'cb' => $actorId,
            ]);

            $adminId = null;
            if (!empty($data['admin_email']) && !empty($data['admin_password'])) {
                $uStmt = $pdo->prepare(
                    "INSERT INTO users (college_id, email, password_hash, full_name, user_type, created_by)
                     VALUES (:cid, :email, :hash, :name, 'college_admin', :cb) RETURNING id"
                );
                $uStmt->execute([
                    'cid' => $collegeId,
                    'email' => $data['admin_email'],
                    'hash' => password_hash($data['admin_password'], PASSWORD_BCRYPT),
                    'name' => $data['admin_name'] ?? 'College Admin',
                    'cb' => $actorId,
                ]);
                $adminId = (int)$uStmt->fetchColumn();

                $rStmt = $pdo->prepare(
                    "INSERT INTO user_roles (user_id, role_id)
                     SELECT :uid, id FROM roles WHERE code = 'college_admin' LIMIT 1"
                );
                $rStmt->execute(['uid' => $adminId]);
            }

            AuditLogger::log('college.onboarded', 'colleges', $collegeId, ['code' => $data['code']], $collegeId);
            return ['college_id' => $collegeId, 'admin_user_id' => $adminId];
        });
    }
}
