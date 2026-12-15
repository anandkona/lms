<?php
declare(strict_types=1);

namespace App\Core;

use PDO;
use Throwable;

final class Database
{
    private static ?PDO $instance = null;

    public static function connection(): PDO
    {
        if (self::$instance === null) {
            $cfg = require dirname(__DIR__, 2) . '/config/database.php';
            if (($cfg['driver'] ?? 'mysql') === 'pgsql') {
                $dsn = sprintf(
                    'pgsql:host=%s;port=%d;dbname=%s;sslmode=%s',
                    $cfg['host'],
                    $cfg['port'],
                    $cfg['name'],
                    $cfg['sslmode'] ?? 'require'
                );
            } else {
                $dsn = sprintf(
                    'mysql:host=%s;port=%d;dbname=%s;charset=%s',
                    $cfg['host'],
                    $cfg['port'],
                    $cfg['name'],
                    $cfg['charset']
                );
            }
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ];
            if (($cfg['driver'] ?? 'mysql') === 'pgsql') {
                /* Neon's pooler (PgBouncer, transaction mode) cannot keep named server-side prepared statements:
                   send each query with its parameters in one message instead (values are still bound, never interpolated) */
                $options[PDO::PGSQL_ATTR_DISABLE_PREPARES] = true;
                /* opening a TLS connection to the cloud database takes ~0.8 s: keep it open between requests */
                $options[PDO::ATTR_PERSISTENT] = filter_var(getenv('DB_PERSISTENT') ?: 'true', FILTER_VALIDATE_BOOLEAN);
            }
            self::$instance = new PDO($dsn, $cfg['user'], $cfg['pass'], $options);
            /* a request that dies inside a transaction must not hand an open transaction to the next one */
            register_shutdown_function(static function (): void {
                try {
                    if (self::$instance !== null && self::$instance->inTransaction()) {
                        self::$instance->rollBack();
                    }
                } catch (\Throwable) {
                }
            });
        }
        return self::$instance;
    }

    public static function transaction(callable $fn): mixed
    {
        $pdo = self::connection();
        $pdo->beginTransaction();
        try {
            $result = $fn($pdo);
            $pdo->commit();
            return $result;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
