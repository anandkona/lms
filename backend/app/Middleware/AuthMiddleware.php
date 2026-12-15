<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\Auth;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class AuthMiddleware
{
    public function handle(Request $request): void
    {
        $user = Auth::user();
        if ($user === null) {
            Response::error('Authentication required', 401);
        }
        TenantContext::setFromSession($user);
    }
}
