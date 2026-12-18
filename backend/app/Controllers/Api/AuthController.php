<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\AuditLogger;
use App\Core\Auth;
use App\Core\Csrf;
use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\UserRepository;

final class AuthController
{
    public function csrf(Request $request): never
    {
        Response::json(['ok' => true, 'csrf_token' => Csrf::token()]);
    }

    public function login(Request $request): never
    {
        $email = trim((string)$request->input('email', ''));
        $password = (string)$request->input('password', '');

        if ($email === '' || $password === '') {
            Response::error('Email and password are required', 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Enter a valid email address', 422);
        }

        $guard = new \App\Services\StudentAuthService();
        if ($guard->isLocked($email, 'STAFF')) {
            Response::error('Too many wrong attempts. Try again after 15 minutes, or use "Forgot password".', 429);
        }
        $user = (new UserRepository())->findByEmail($email);
        /* 'invited' = a College Admin created at onboarding who has not signed in yet; the first sign-in activates the account */
        if (!$user || !in_array($user['status'], ['active', 'invited'], true) || !password_verify($password, $user['password_hash'])) {
            $guard->noteFailure($email, 'STAFF');
            Response::error('Invalid credentials', 401);
        }
        $guard->clearFailures($email, 'STAFF');
        if ($user['user_type'] === 'student') { // only said after the right password, so it reveals nothing
            Response::error('Students sign in with their roll number. Choose "Student" above.', 403);
        }
        if ($user['status'] === 'invited') {
            Database::connection()->prepare("UPDATE users SET status = 'active' WHERE id = :id AND status = 'invited'")->execute(['id' => $user['id']]);
            $user['status'] = 'active';
        }

        Auth::login($user);
        AuditLogger::log('auth.login', 'users', (int)$user['id']);

        $out = [
            'ok' => true,
            'user' => Auth::user(),
            'permissions' => $this->loadPermissions((int)$user['id']),
            'csrf_token' => Csrf::token(),
        ];
        /* the app's data comes with the answer: saves the browser a second request right after signing in */
        try {
            $dc = new DataController();
            if (!$dc->onHold(Auth::user())) { // an on-hold college gets no data: the app's normal load then shows the on-hold message
                $out['data'] = $dc->payload(Auth::user());
            }
        } catch (\Throwable $e) {
            error_log('login payload: ' . $e->getMessage()); // the app then loads it with GET /api/data/bootstrap as before
        }
        Response::json($out);
    }

    public function logout(Request $request): never
    {
        AuditLogger::log('auth.logout');
        Auth::logout();
        Response::json(['ok' => true]);
    }

    public function me(Request $request): never
    {
        $user = Auth::user();
        Response::json([
            'ok' => true,
            'user' => $user,
            'permissions' => $user ? $this->loadPermissions((int)$user['id']) : [],
        ]);
    }

    /** Change my password: the current password must be correct; the new one follows the platform's minimum length */
    public function changePassword(Request $request): never
    {
        $user = Auth::user();
        if (!$user) {
            Response::error('Authentication required', 401);
        }
        $current = (string)$request->input('current_password', '');
        $next = (string)$request->input('new_password', '');
        $pdo = Database::connection();
        $min = (int)($pdo->query("SELECT setting_value FROM platform_settings WHERE setting_key = 'security.password_min_length'")->fetchColumn() ?: 8);
        if (strlen($next) < $min || !preg_match('/[A-Za-z]/', $next) || !preg_match('/\d/', $next)) {
            Response::error("The new password needs at least $min characters with letters and numbers", 422);
        }
        $st = $pdo->prepare('SELECT password_hash FROM users WHERE id = :id');
        $st->execute(['id' => (int)$user['id']]);
        if (!password_verify($current, (string)$st->fetchColumn())) {
            Response::error('Your current password is not correct', 422);
        }
        if (hash_equals($current, $next)) {
            Response::error('The new password must be different from the current one', 422);
        }
        $pdo->prepare('UPDATE users SET password_hash = :h, updated_at = CURRENT_TIMESTAMP WHERE id = :id')
            ->execute(['h' => password_hash($next, PASSWORD_BCRYPT), 'id' => (int)$user['id']]);
        AuditLogger::log('auth.password.change', 'users', (int)$user['id']);
        Response::json(['ok' => true]);
    }

    public function updateProfile(Request $request): never
    {
        $user = Auth::user();
        if (!$user) {
            Response::error('Authentication required', 401);
        }
        $uid = (int)$user['id'];
        $fullName = trim((string)$request->input('full_name', $user['full_name']));
        /* the password is changed only through POST /api/auth/password, which checks the current one */
        $pdo = Database::connection();
        $stmt = $pdo->prepare('UPDATE users SET full_name = :name, updated_at = CURRENT_TIMESTAMP WHERE id = :id');
        $stmt->execute(['name' => $fullName, 'id' => $uid]);

        $_SESSION['auth_user']['full_name'] = $fullName;
        AuditLogger::log('profile.updated', 'users', $uid);
        Response::json(['ok' => true, 'user' => Auth::user()]);
    }

    private function loadPermissions(int $userId): array
    {
        $stmt = Database::connection()->prepare(
            'SELECT p.code, rp.access_level
             FROM user_roles ur
             JOIN role_permissions rp ON rp.role_id = ur.role_id
             JOIN permissions p ON p.id = rp.permission_id
             WHERE ur.user_id = :uid'
        );
        $stmt->execute(['uid' => $userId]);
        $perms = [];
        foreach ($stmt->fetchAll() as $row) {
            $perms[$row['code']] = $row['access_level'];
        }
        return $perms;
    }
}
