<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\AuditLogger;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\CollegeRepository;
use App\Services\CollegeService;

final class SuperAdminController
{
    public function listColleges(Request $request): never
    {
        Response::json(['ok' => true, 'data' => (new CollegeRepository())->all()]);
    }

    public function onboardCollege(Request $request): never
    {
        $code = trim((string)$request->input('code', ''));
        $name = trim((string)$request->input('name', ''));
        $email = trim((string)$request->input('email', ''));

        if ($code === '' || $name === '' || $email === '') {
            Response::error('code, name, and email are required', 422);
        }

        $phone = trim((string)$request->input('phone', ''));
        if ($phone !== '' && !\App\Core\Validator::isPhone($phone)) {
            Response::error('Phone number must be a valid 10-digit mobile number', 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Enter a valid college email address', 422);
        }

        $res = (new CollegeService())->onboard($request->body);
        Response::json(['ok' => true, 'data' => $res], 201);
    }

    public function updateCollegeStatus(Request $request, array $params): never
    {
        $id = (int)($params['id'] ?? 0);
        $status = (string)$request->input('status', '');
        if (!in_array($status, ['active', 'suspended', 'expired', 'archived'], true)) {
            Response::error('Invalid status', 422);
        }

        (new CollegeRepository())->updateStatus($id, $status);
        AuditLogger::log('college.status_updated', 'colleges', $id, ['status' => $status], $id);
        Response::json(['ok' => true]);
    }

    public function updateQuota(Request $request, array $params): never
    {
        $id = (int)($params['id'] ?? 0);
        $pdo = \App\Core\Database::connection();
        $stmt = $pdo->prepare(
            'UPDATE license_quotas SET max_students = :ms, max_faculty = :mf, max_admins = :ma, updated_at = CURRENT_TIMESTAMP WHERE college_id = :cid'
        );
        $stmt->execute([
            'ms' => (int)$request->input('max_students', 500),
            'mf' => (int)$request->input('max_faculty', 50),
            'ma' => (int)$request->input('max_admins', 5),
            'cid' => $id,
        ]);
        AuditLogger::log('quota.updated', 'license_quotas', $id, $request->body, $id);
        Response::json(['ok' => true]);
    }

    public function listSettings(Request $request): never
    {
        $rows = \App\Core\Database::connection()->query('SELECT setting_key, setting_value, updated_at FROM platform_settings ORDER BY setting_key')->fetchAll();
        Response::json(['ok' => true, 'data' => $rows]);
    }

    public function saveSetting(Request $request): never
    {
        $key = trim((string)$request->input('setting_key', ''));
        $val = (string)$request->input('setting_value', '');
        if ($key === '') {
            Response::error('setting_key is required', 422);
        }
        $stmt = \App\Core\Database::connection()->prepare(
            'INSERT INTO platform_settings (setting_key, setting_value) VALUES (:k, :v)
             ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP'
        );
        $stmt->execute(['k' => $key, 'v' => $val]);
        AuditLogger::log('platform_setting.updated', 'platform_settings', null, ['key' => $key]);
        Response::json(['ok' => true]);
    }

    public function listAuditLogs(Request $request): never
    {
        /* the Super Admin sees the whole platform; anyone else with audit access only their own college's entries */
        $me = \App\Core\Auth::user();
        $own = ($me['user_type'] ?? '') !== 'super_admin';
        if ($own && empty($me['college_id'])) {
            Response::error('Forbidden', 403);
        }
        $st = \App\Core\Database::connection()->prepare(
            'SELECT id, college_id, actor_user_id, action_type, target_table, target_record_id, ip_address, created_at
             FROM audit_logs' . ($own ? ' WHERE college_id = :cid' : '') . ' ORDER BY id DESC LIMIT 100'
        );
        $st->execute($own ? ['cid' => (int)$me['college_id']] : []);
        $rows = $st->fetchAll();
        Response::json(['ok' => true, 'data' => $rows]);
    }
}
