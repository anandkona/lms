<?php
/* Applies one SQL migration file to the database in .env.
   php database/tools/run_migration.php 003_app_tables_pgsql.sql [--dry-run]
   --dry-run runs everything inside a transaction and rolls it back (nothing is kept). */
declare(strict_types=1);
$root = dirname(__DIR__, 2);
foreach (file("$root/.env", FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
    $l = trim($l);
    if ($l !== '' && $l[0] !== '#' && str_contains($l, '=')) { [$k, $v] = explode('=', $l, 2); putenv(trim($k) . '=' . trim($v, " \t\"'")); }
}
require "$root/app/Core/Database.php";
$file = basename($argv[1] ?? '');
$sql = file_get_contents("$root/database/migrations/$file") ?: exit("Migration not found: $file\n");
$dry = in_array('--dry-run', $argv, true);
if ($dry) { $sql = preg_replace('/^COMMIT;\s*$/m', 'ROLLBACK;', $sql); }
$pdo = App\Core\Database::connection();
echo 'Database: ', $pdo->query('SELECT current_database()')->fetchColumn(), $dry ? ' (dry run, rolled back)' : '', "\n";
$t = microtime(true);
$pdo->exec($sql);
echo "$file ", $dry ? 'ran without errors' : 'applied', ' in ', round(microtime(true) - $t, 1), " s\n";
if (!$dry) { @unlink("$root/storage/cache/column_types.json"); } // the data API re-reads the column types
