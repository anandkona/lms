<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\Csrf;
use App\Core\Request;
use App\Core\Response;

final class CsrfMiddleware
{
    public function handle(Request $request): void
    {
        if (in_array($request->method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }
        $token = $request->header('X-CSRF-Token') ?? ($request->body['_csrf'] ?? null);
        if (!Csrf::verify(is_string($token) ? $token : null)) {
            Response::error('Invalid or missing CSRF token', 403, ['csrf' => true]); // 419 is not a standard status: Apache turns it into 500
        }
    }
}
