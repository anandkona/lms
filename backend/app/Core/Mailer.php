<?php
declare(strict_types=1);

namespace App\Core;

use RuntimeException;

/**
 * Transactional e-mail through Brevo's HTTP API. BREVO_API_KEY, MAIL_FROM and MAIL_FROM_NAME come from .env and never reach the browser.
 * "accepted" means Brevo took the message; only its delivery report (see delivery()) can say it arrived.
 * Without a key, and only outside production, messages are written to storage/logs/mail-outbox.log for testing.
 */
final class Mailer
{
    private const API = 'https://api.brevo.com/v3';

    public static function configured(): bool
    {
        return (string)getenv('BREVO_API_KEY') !== '' && filter_var((string)getenv('MAIL_FROM'), FILTER_VALIDATE_EMAIL) !== false;
    }

    /** returns ['delivery' => 'accepted'|'logged', 'id' => Brevo message id or ''] */
    public static function send(string $to, string $subject, string $body, ?string $html = null): array
    {
        if (!filter_var($to, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $to . $subject)) {
            throw new RuntimeException('Invalid e-mail address');
        }
        if (!self::configured()) {
            if (getenv('APP_ENV') === 'production') {
                throw new RuntimeException('E-mail is not set up on the server');
            }
            $dir = dirname(__DIR__, 2) . '/storage/logs';
            @mkdir($dir, 0775, true);
            file_put_contents("$dir/mail-outbox.log", '---- ' . date('Y-m-d H:i:s') . "\nTo: $to\nSubject: $subject\n\n$body\n\n", FILE_APPEND | LOCK_EX);
            return ['delivery' => 'logged', 'id' => ''];
        }
        [$status, $data] = self::call('/smtp/email', [
            'sender' => ['email' => (string)getenv('MAIL_FROM'), 'name' => (string)(getenv('MAIL_FROM_NAME') ?: 'Agnes LMS')],
            'to' => [['email' => $to]],
            'subject' => $subject,
            'textContent' => $body,
        ] + ($html !== null ? ['htmlContent' => $html] : []));
        if ($status !== 201) {
            throw new RuntimeException('Brevo did not accept the e-mail: ' . ($data['message'] ?? "HTTP $status"));
        }
        return ['delivery' => 'accepted', 'id' => (string)($data['messageId'] ?? '')];
    }

    /** what Brevo reports for one message: delivered, bounced, blocked… ('pending' until it says something) */
    public static function delivery(string $messageId): string
    {
        [$status, $data] = self::call('/smtp/statistics/events?limit=50&messageId=' . rawurlencode($messageId));
        if ($status !== 200) {
            throw new RuntimeException('Could not read the delivery report: ' . ($data['message'] ?? "HTTP $status"));
        }
        $events = array_column($data['events'] ?? [], 'event');
        foreach (['delivered', 'hardBounces', 'softBounces', 'blocked', 'invalid', 'spam', 'error', 'deferred'] as $e) {
            if (in_array($e, $events, true)) {
                return $e;
            }
        }
        return 'pending';
    }

    private static function call(string $path, ?array $body = null): array
    {
        $ch = curl_init(self::API . $path);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 20,
            CURLOPT_HTTPHEADER => ['api-key: ' . getenv('BREVO_API_KEY'), 'accept: application/json', 'content-type: application/json']]);
        if ($body !== null) {
            curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body)]);
        }
        if (PHP_OS_FAMILY === 'Windows' && defined('CURLSSLOPT_NATIVE_CA')) {
            curl_setopt($ch, CURLOPT_SSL_OPTIONS, CURLSSLOPT_NATIVE_CA);
        }
        $raw = curl_exec($ch);
        if ($raw === false) {
            throw new RuntimeException('Cannot reach Brevo: ' . curl_error($ch));
        }
        return [(int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE), json_decode((string)$raw, true) ?: []];
    }
}
