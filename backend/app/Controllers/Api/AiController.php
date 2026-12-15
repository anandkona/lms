<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Auth;
use App\Core\Database;
use App\Core\Request;
use App\Core\Response;

/**
 * POST /api/ai/chat — the app's AI requests go through the server:
 *   - the provider (URL, model, key) comes from platform settings and the key never reaches the browser
 *   - the provider refuses calls made directly from web pages, so the server makes them
 *   - the college's daily AI limit is checked here, not only in the browser
 * Body: { messages: [{role, content}], temperature?, max_tokens?, stream? }
 * stream=true relays the provider's server-sent events as they arrive; otherwise returns { ok, text }.
 */
final class AiController
{
    private const DEFAULTS = ['ai.enabled' => 'true', 'ai.api_url' => 'https://text.pollinations.ai/openai', 'ai.model' => 'openai', 'ai.api_key' => ''];

    public function chat(Request $request): never
    {
        $me = Auth::user();
        if (!$me) {
            Response::error('Unauthenticated', 401);
        }
        $pdo = Database::connection();
        $cfg = self::DEFAULTS;
        foreach ($pdo->query("SELECT setting_key, setting_value FROM platform_settings WHERE setting_key LIKE 'ai.%'") as $r) {
            if ($r['setting_value'] !== null && $r['setting_value'] !== '') {
                $cfg[$r['setting_key']] = (string)$r['setting_value'];
            }
        }
        if ($cfg['ai.enabled'] === 'false') {
            Response::error('AI is switched off by the platform admin', 503);
        }
        /* daily limit per user (college setting, else the platform default) */
        if ($me['college_id'] !== null) {
            $lim = $pdo->prepare('SELECT ai_daily_limit FROM college_settings WHERE college_id = :c ORDER BY id LIMIT 1');
            $lim->execute(['c' => $me['college_id']]);
            $limit = (int)($lim->fetchColumn() ?: ($cfg['ai.default_daily_limit'] ?? 20));
            $used = $pdo->prepare("SELECT count(*) FROM ai_usage_log WHERE user_id = :u AND created_at >= CURRENT_DATE AND deleted_at IS NULL");
            $used->execute(['u' => $me['id']]);
            if ($limit > 0 && (int)$used->fetchColumn() > $limit) {
                Response::error("Daily AI limit reached ($limit). It resets tomorrow.", 429);
            }
        }
        $messages = $request->body['messages'] ?? null;
        if (!is_array($messages) || !$messages) {
            Response::error('messages are required', 422);
        }
        $clean = [];
        foreach (array_slice($messages, -20) as $m) {
            $role = in_array($m['role'] ?? '', ['system', 'user', 'assistant'], true) ? $m['role'] : 'user';
            $clean[] = ['role' => $role, 'content' => mb_substr((string)($m['content'] ?? ''), 0, 8000)];
        }
        $stream = (bool)($request->body['stream'] ?? false);
        $payload = json_encode([
            'model' => $cfg['ai.model'],
            'messages' => $clean,
            'temperature' => max(0, min(1.5, (float)($request->body['temperature'] ?? 0.5))),
            'max_tokens' => max(50, min(2000, (int)($request->body['max_tokens'] ?? 900))),
            'stream' => $stream,
        ], JSON_UNESCAPED_UNICODE);
        session_write_close(); // a long answer must not block the user's other requests
        set_time_limit(120);

        $ch = curl_init($cfg['ai.api_url']);
        $headers = ['Content-Type: application/json'];
        if ($cfg['ai.api_key'] !== '') {
            $headers[] = 'Authorization: Bearer ' . $cfg['ai.api_key'];
        }
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $payload, CURLOPT_HTTPHEADER => $headers, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 90]);
        if (PHP_OS_FAMILY === 'Windows' && defined('CURLSSLOPT_NATIVE_CA')) {
            curl_setopt($ch, CURLOPT_SSL_OPTIONS, CURLSSLOPT_NATIVE_CA); // trust the Windows certificate store (PHP on Windows ships without one)
        }

        if (!$stream) {
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            $body = curl_exec($ch);
            $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            curl_close($ch);
            $text = is_string($body) ? (json_decode($body, true)['choices'][0]['message']['content'] ?? null) : null;
            if ($code !== 200 || !is_string($text) || trim($text) === '') {
                Response::error('The AI service is busy. Try again in a moment.', 502);
            }
            Response::json(['ok' => true, 'text' => $text]);
        }

        /* streaming: pass the provider's events straight through */
        while (ob_get_level() > 0) {
            ob_end_flush();
        }
        $started = false;
        curl_setopt($ch, CURLOPT_WRITEFUNCTION, function ($ch, string $chunk) use (&$started): int {
            if (!$started) {
                $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
                if ($code !== 200) {
                    return 0; // stop; handled below
                }
                header('Content-Type: text/event-stream; charset=utf-8');
                header('Cache-Control: no-cache');
                header('X-Accel-Buffering: no');
                $started = true;
            }
            echo $chunk;
            flush();
            return strlen($chunk);
        });
        curl_exec($ch);
        curl_close($ch);
        if (!$started) {
            Response::error('The AI service is busy. Try again in a moment.', 502);
        }
        exit;
    }
}
