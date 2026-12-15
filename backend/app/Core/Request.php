<?php
declare(strict_types=1);

namespace App\Core;

final class Request
{
    public readonly string $method;
    public readonly string $path;
    public readonly array $query;
    public readonly array $body;
    public readonly array $headers;
    public readonly string $ip;

    public function __construct()
    {
        $this->method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        $uri = $_SERVER['REQUEST_URI'] ?? '/';
        $this->path = '/' . trim((string)parse_url($uri, PHP_URL_PATH), '/');
        $this->query = $_GET ?? [];
        $this->headers = function_exists('getallheaders') ? (getallheaders() ?: []) : [];
        $this->ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';

        $raw = file_get_contents('php://input');
        $decoded = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
        $this->body = is_array($decoded) ? $decoded : ($_POST ?? []);
    }

    public function header(string $name): ?string
    {
        foreach ($this->headers as $k => $v) {
            if (strcasecmp((string)$k, $name) === 0) {
                return (string)$v;
            }
        }
        return null;
    }

    public function input(string $key, mixed $default = null): mixed
    {
        return $this->body[$key] ?? $this->query[$key] ?? $default;
    }
}
