<?php
declare(strict_types=1);

namespace App\Core;

final class Csrf
{
    public static function token(): string
    {
        Auth::startSession();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }

    public static function verify(?string $candidate): bool
    {
        Auth::startSession();
        $expected = $_SESSION['csrf_token'] ?? '';
        return $expected !== '' && is_string($candidate) && hash_equals($expected, $candidate);
    }
}
