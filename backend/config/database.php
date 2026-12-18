<?php
declare(strict_types=1);

$url = trim((string)(getenv('DATABASE_URL') ?: ''), " \t\n\r\"'"); // tolerate quotes / spaces pasted into the host's settings
if ($url !== '') {
    $parts = parse_url($url);
    parse_str($parts['query'] ?? '', $query);
    return [
        'driver' => 'pgsql',
        'host' => $parts['host'] ?? '127.0.0.1',
        'port' => (int)($parts['port'] ?? 5432),
        'name' => ltrim((string)($parts['path'] ?? '/neondb'), '/'),
        'user' => urldecode((string)($parts['user'] ?? '')),
        'pass' => urldecode((string)($parts['pass'] ?? '')),
        'sslmode' => $query['sslmode'] ?? 'require',
        'charset' => 'utf8mb4',
    ];
}

return [
    'driver' => getenv('DB_DRIVER') ?: 'pgsql',
    'host' => getenv('DB_HOST') ?: '127.0.0.1',
    'port' => (int)(getenv('DB_PORT') ?: 5432),
    'name' => getenv('DB_NAME') ?: 'neondb',
    'user' => getenv('DB_USER') ?: 'neondb_owner',
    'pass' => getenv('DB_PASS') ?: '',
    'sslmode' => getenv('DB_SSLMODE') ?: 'require',
    'charset' => 'utf8mb4',
];
