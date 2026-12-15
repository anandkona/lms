<?php
declare(strict_types=1);

return [
    'name' => getenv('APP_NAME') ?: 'Agnes CRT & LMS',
    'env' => getenv('APP_ENV') ?: 'local',
    'debug' => filter_var(getenv('APP_DEBUG') ?: 'true', FILTER_VALIDATE_BOOLEAN),
    'url' => getenv('APP_URL') ?: 'http://localhost:8000',
    'session' => [
        'name' => getenv('SESSION_NAME') ?: 'agnes_crt_session',
        'secure' => filter_var(getenv('SESSION_SECURE') ?: 'false', FILTER_VALIDATE_BOOLEAN),
        'httponly' => true,
        'samesite' => 'Lax',
    ],
];
