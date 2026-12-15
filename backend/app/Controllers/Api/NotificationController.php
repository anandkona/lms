<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class NotificationController
{
    public function listMine(Request $request): never
    {
        $stmt = Database::connection()->prepare(
            'SELECT * FROM notifications WHERE user_id = :uid ORDER BY id DESC LIMIT 50'
        );
        $stmt->execute(['uid' => (int)TenantContext::userId()]);
        Response::json(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    public function markRead(Request $request, array $params): never
    {
        $stmt = Database::connection()->prepare(
            'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = :id AND user_id = :uid'
        );
        $stmt->execute(['id' => (int)($params['id'] ?? 0), 'uid' => (int)TenantContext::userId()]);
        Response::json(['ok' => true]);
    }
}
