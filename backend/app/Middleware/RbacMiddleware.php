<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class RbacMiddleware
{
    public static function require(string $permissionCode, array $allowedLevels = ['F', 'S', 'R']): callable
    {
        return static function (Request $request) use ($permissionCode, $allowedLevels): void {
            $userId = TenantContext::userId();
            if ($userId === null) {
                Response::error('Authentication required', 401);
            }
            if (TenantContext::isSuperAdmin()) {
                return;
            }

            $pdo = Database::connection();
            $stmt = $pdo->prepare(
                "SELECT rp.access_level
                 FROM user_roles ur
                 JOIN role_permissions rp ON rp.role_id = ur.role_id
                 JOIN permissions p ON p.id = rp.permission_id
                 WHERE ur.user_id = :uid AND p.code = :perm"
            );
            $stmt->execute(['uid' => $userId, 'perm' => $permissionCode]);
            $rows = $stmt->fetchAll();

            foreach ($rows as $row) {
                if (in_array($row['access_level'], $allowedLevels, true)) {
                    return;
                }
            }

            Response::error("Forbidden: missing permission '{$permissionCode}'", 403);
        };
    }
}
