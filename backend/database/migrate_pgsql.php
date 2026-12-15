<?php
declare(strict_types=1);

$envFile = dirname(__DIR__) . '/.env';
if (is_file($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
            continue;
        }
        [$k, $v] = explode('=', $line, 2);
        $v = trim($v, " \t\n\r\0\x0B\"'");
        putenv(trim($k) . '=' . $v);
    }
}

require dirname(__DIR__) . '/app/Core/Database.php';

$pdo = App\Core\Database::connection();
echo 'Connected to: ' . $pdo->query('SELECT current_database()')->fetchColumn() . PHP_EOL;

$fileArg = null;
foreach ($argv ?? [] as $arg) {
    if (str_starts_with($arg, '--file=')) {
        $fileArg = substr($arg, 7);
    }
}

if ($fileArg !== null) {
    $pdo->exec(file_get_contents(__DIR__ . '/migrations/' . basename($fileArg)));
    echo $fileArg . ' applied successfully.' . PHP_EOL;
    exit(0);
}

if (!in_array('--seed-only', $argv ?? [], true)) {
    $schemaSql = file_get_contents(__DIR__ . '/migrations/001_init_schema_pgsql.sql');
    $pdo->exec($schemaSql);
    echo 'Schema applied successfully.' . PHP_EOL;
}

$seedSql = file_get_contents(__DIR__ . '/seeds/001_roles_permissions_plans.sql');
$pdo->exec($seedSql);
echo 'Seeds applied successfully.' . PHP_EOL;
