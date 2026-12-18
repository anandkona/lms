<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

final class UserRepository extends BaseRepository
{
    public function findByEmail(string $email): ?array
    {
        $stmt = Database::connection()->prepare(
            'SELECT * FROM users WHERE lower(email) = lower(:email) AND deleted_at IS NULL ORDER BY id LIMIT 1'
        );
        $stmt->execute(['email' => trim($email)]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public function listByType(?string $userType = null): array
    {
        $cid = $this->collegeId();
        if ($userType !== null) {
            $stmt = $this->pdo()->prepare(
                'SELECT id, college_id, email, full_name, phone, user_type, status, last_login_at, created_at
                 FROM users WHERE college_id = :cid AND user_type = :ut AND deleted_at IS NULL ORDER BY id DESC'
            );
            $stmt->execute(['cid' => $cid, 'ut' => $userType]);
            return $stmt->fetchAll();
        }
        $stmt = $this->pdo()->prepare(
            'SELECT id, college_id, email, full_name, phone, user_type, status, last_login_at, created_at
             FROM users WHERE college_id = :cid AND deleted_at IS NULL ORDER BY id DESC'
        );
        $stmt->execute(['cid' => $cid]);
        return $stmt->fetchAll();
    }
}
