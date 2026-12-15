<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class TenantMiddleware
{
    public function handle(Request $request): void
    {
        if (TenantContext::isSuperAdmin()) {
            return;
        }
        $collegeId = TenantContext::collegeId();
        if ($collegeId === null) {
            Response::error('No tenant associated with this account', 403);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT status FROM colleges WHERE id = :id AND deleted_at IS NULL LIMIT 1');
        $stmt->execute(['id' => $collegeId]);
        $college = $stmt->fetch();
        if (!$college || $college['status'] !== 'active') {
            Response::error('College account is suspended or inactive', 403);
        }
    }
}
