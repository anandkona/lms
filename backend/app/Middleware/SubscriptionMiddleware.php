<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class SubscriptionMiddleware
{
    public function handle(Request $request): void
    {
        if (TenantContext::isSuperAdmin()) {
            return;
        }
        $collegeId = TenantContext::requireCollegeId();
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT status, ends_at, grace_until FROM subscriptions
             WHERE college_id = :cid AND deleted_at IS NULL
             ORDER BY id DESC LIMIT 1"
        );
        $stmt->execute(['cid' => $collegeId]);
        $sub = $stmt->fetch();

        if (!$sub || !in_array($sub['status'], ['active', 'grace'], true)) {
            Response::error('Active subscription required', 402);
        }

        $today = date('Y-m-d');
        $limitDate = $sub['status'] === 'grace' && $sub['grace_until'] ? $sub['grace_until'] : $sub['ends_at'];
        if ($today > $limitDate) {
            Response::error('Subscription expired; tenant data is preserved in read-locked state', 402);
        }
    }
}
