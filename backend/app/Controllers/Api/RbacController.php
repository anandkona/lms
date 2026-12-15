<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\AuditLogger;
use App\Core\Database;
use App\Core\Request;
use App\Core\Response;

final class RbacController
{
    public function listMatrix(Request $request): never
    {
        $pdo = Database::connection();
        $roles = $pdo->query('SELECT id, code, name, scope FROM roles ORDER BY id ASC')->fetchAll();
        $permissions = $pdo->query('SELECT id, code, module, description FROM permissions ORDER BY id ASC')->fetchAll();
        $mappings = $pdo->query('SELECT role_id, permission_id, access_level FROM role_permissions')->fetchAll();

        Response::json([
            'ok' => true,
            'data' => [
                'roles' => $roles,
                'permissions' => $permissions,
                'mappings' => $mappings,
            ],
        ]);
    }

    public function updateRolePermission(Request $request): never
    {
        $roleId = (int)$request->input('role_id', 0);
        $permissionId = (int)$request->input('permission_id', 0);
        $level = (string)$request->input('access_level', '');

        if ($roleId <= 0 || $permissionId <= 0 || !in_array($level, ['F', 'S', 'R', 'NONE'], true)) {
            Response::error('role_id, permission_id, and valid access_level (F, S, R, NONE) are required', 422);
        }

        $pdo = Database::connection();
        if ($level === 'NONE') {
            $stmt = $pdo->prepare('DELETE FROM role_permissions WHERE role_id = :rid AND permission_id = :pid');
            $stmt->execute(['rid' => $roleId, 'pid' => $permissionId]);
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO role_permissions (role_id, permission_id, access_level)
                 VALUES (:rid, :pid, :lvl)
                 ON CONFLICT (role_id, permission_id)
                 DO UPDATE SET access_level = EXCLUDED.access_level'
            );
            $stmt->execute(['rid' => $roleId, 'pid' => $permissionId, 'lvl' => $level]);
        }

        AuditLogger::log('rbac.updated', 'role_permissions', $roleId, ['permission_id' => $permissionId, 'access_level' => $level]);
        Response::json(['ok' => true]);
    }
}
