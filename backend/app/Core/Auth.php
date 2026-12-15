<?php
declare(strict_types=1);

namespace App\Core;

final class Auth
{
    public static function startSession(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        $cfg = require dirname(__DIR__, 2) . '/config/app.php';
        /* PHP's default keeps an idle session only 24 minutes; after that the session (and its CSRF token)
           is gone and every save fails with "Invalid or missing CSRF token". Keep it for a working day. */
        ini_set('session.gc_maxlifetime', (string)(max(30, (int)(getenv('SESSION_LIFETIME_MINUTES') ?: 480)) * 60));
        session_name($cfg['session']['name']);
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'secure' => $cfg['session']['secure'],
            'httponly' => $cfg['session']['httponly'],
            'samesite' => $cfg['session']['samesite'],
        ]);
        session_start();
    }

    public static function login(array $user): void
    {
        self::startSession();
        session_regenerate_id(true);
        $_SESSION['auth_user'] = [
            'id' => (int)$user['id'],
            'college_id' => $user['college_id'] !== null ? (int)$user['college_id'] : null,
            'email' => $user['email'],
            'full_name' => $user['full_name'],
            'user_type' => $user['user_type'],
        ];
        TenantContext::setFromSession($_SESSION['auth_user']);
    }

    public static function logout(): void
    {
        self::startSession();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
    }

    public static function user(): ?array
    {
        self::startSession();
        return $_SESSION['auth_user'] ?? null;
    }
}
