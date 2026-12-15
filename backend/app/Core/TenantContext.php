<?php
declare(strict_types=1);

namespace App\Core;

final class TenantContext
{
    private static ?int $collegeId = null;
    private static ?int $userId = null;
    private static ?string $userType = null;

    public static function setFromSession(array $user): void
    {
        self::$userId = (int)$user['id'];
        self::$userType = (string)$user['user_type'];
        self::$collegeId = $user['college_id'] !== null ? (int)$user['college_id'] : null;
    }

    public static function collegeId(): ?int
    {
        return self::$collegeId;
    }

    public static function requireCollegeId(): int
    {
        if (self::$collegeId === null) {
            Response::error('Tenant context required for this operation', 403);
        }
        return self::$collegeId;
    }

    public static function userId(): ?int
    {
        return self::$userId;
    }

    public static function userType(): ?string
    {
        return self::$userType;
    }

    public static function isSuperAdmin(): bool
    {
        return self::$userType === 'super_admin';
    }
}
