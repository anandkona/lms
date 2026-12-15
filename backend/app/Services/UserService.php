<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\AuditLogger;
use App\Core\Database;
use App\Core\QuotaGuard;
use App\Core\TenantContext;
use PDO;

final class UserService
{
    public function createUser(array $data): int
    {
        $collegeId = TenantContext::requireCollegeId();
        $actorId = TenantContext::userId();
        $userType = (string)$data['user_type'];

        return Database::transaction(function (PDO $pdo) use ($collegeId, $actorId, $userType, $data): int {
            QuotaGuard::assertAvailable($pdo, $collegeId, $userType, 1);

            $stmt = $pdo->prepare(
                'INSERT INTO users (college_id, email, password_hash, full_name, phone, user_type, created_by)
                 VALUES (:cid, :email, :hash, :name, :phone, :ut, :cb) RETURNING id'
            );
            $stmt->execute([
                'cid' => $collegeId,
                'email' => $data['email'],
                'hash' => password_hash($data['password'], PASSWORD_BCRYPT),
                'name' => $data['full_name'],
                'phone' => $data['phone'] ?? null,
                'ut' => $userType,
                'cb' => $actorId,
            ]);
            $userId = (int)$stmt->fetchColumn();

            $rStmt = $pdo->prepare('INSERT INTO user_roles (user_id, role_id) SELECT :uid, id FROM roles WHERE code = :code LIMIT 1');
            $rStmt->execute(['uid' => $userId, 'code' => $userType]);

            if ($userType === 'student') {
                $spStmt = $pdo->prepare(
                    'INSERT INTO student_profiles (college_id, user_id, roll_number, created_by) VALUES (:cid, :uid, :roll, :cb)'
                );
                $spStmt->execute([
                    'cid' => $collegeId,
                    'uid' => $userId,
                    'roll' => $data['roll_number'] ?? ('STU-' . $userId),
                    'cb' => $actorId,
                ]);
            } elseif ($userType === 'faculty') {
                $fpStmt = $pdo->prepare(
                    'INSERT INTO faculty_profiles (college_id, user_id, employee_id, created_by) VALUES (:cid, :uid, :emp, :cb)'
                );
                $fpStmt->execute([
                    'cid' => $collegeId,
                    'uid' => $userId,
                    'emp' => $data['employee_id'] ?? ('FAC-' . $userId),
                    'cb' => $actorId,
                ]);
            }

            AuditLogger::log('user.created', 'users', $userId, ['user_type' => $userType, 'email' => $data['email']]);
            return $userId;
        });
    }
}
