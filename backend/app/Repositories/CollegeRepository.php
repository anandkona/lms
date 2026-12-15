<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

final class CollegeRepository
{
    public function all(): array
    {
        $stmt = Database::connection()->query(
            'SELECT c.*, lq.max_students, lq.max_faculty, lq.max_admins, s.status AS subscription_status, s.ends_at
             FROM colleges c
             LEFT JOIN license_quotas lq ON lq.college_id = c.id
             LEFT JOIN subscriptions s ON s.id = (SELECT MAX(id) FROM subscriptions WHERE college_id = c.id AND deleted_at IS NULL)
             WHERE c.deleted_at IS NULL
             ORDER BY c.id DESC'
        );
        return $stmt->fetchAll();
    }

    public function findById(int $id): ?array
    {
        $stmt = Database::connection()->prepare('SELECT * FROM colleges WHERE id = :id AND deleted_at IS NULL LIMIT 1');
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public function updateStatus(int $id, string $status): void
    {
        $stmt = Database::connection()->prepare('UPDATE colleges SET status = :st WHERE id = :id');
        $stmt->execute(['st' => $status, 'id' => $id]);
    }
}
