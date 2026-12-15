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
        putenv(trim($k) . '=' . trim($v, " \t\n\r\0\x0B\"'"));
    }
}

require dirname(__DIR__) . '/app/Core/Database.php';

$pdo = App\Core\Database::connection();
$backupDir = dirname(__DIR__) . '/storage/backups';
if (!is_dir($backupDir)) {
    mkdir($backupDir, 0775, true);
}

$filename = $backupDir . '/neondb_backup_' . date('Y-m-d_His') . '.sql';
$fh = fopen($filename, 'wb');
fwrite($fh, "-- Neon PostgreSQL Backup (" . date('c') . ")\n\n");

$tables = $pdo->query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
)->fetchAll(PDO::FETCH_COLUMN);

foreach ($tables as $table) {
    $rows = $pdo->query("SELECT * FROM \"{$table}\"")->fetchAll(PDO::FETCH_ASSOC);
    if ($rows === []) {
        continue;
    }
    fwrite($fh, "-- Table: {$table}\n");
    foreach ($rows as $row) {
        $cols = array_map(fn(string $c): string => "\"{$c}\"", array_keys($row));
        $vals = array_map(function (mixed $v) use ($pdo): string {
            if ($v === null) {
                return 'NULL';
            }
            if (is_bool($v)) {
                return $v ? 'TRUE' : 'FALSE';
            }
            return $pdo->quote((string)$v);
        }, array_values($row));
        fwrite($fh, "INSERT INTO \"{$table}\" (" . implode(', ', $cols) . ") VALUES (" . implode(', ', $vals) . ");\n");
    }
    fwrite($fh, "\n");
}

fclose($fh);
echo "Backup saved to: {$filename}" . PHP_EOL;
