<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\AuditLogger;
use App\Core\Mailer;
use App\Core\Request;
use App\Core\Response;
use App\Services\PasswordRecoveryService;
use App\Services\RecoveryException;
use App\Services\StudentAuthService;
use RuntimeException;

/** "Forgot password" for every role: start → (resend) → verify → reset. See PasswordRecoveryService. */
final class PasswordRecoveryController
{
    private function text(Request $request, string $key, int $max): string
    {
        $v = $request->input($key, '');
        return is_scalar($v) ? mb_substr(trim((string)$v), 0, $max) : '';
    }

    /** runs one step and turns any refusal into a JSON answer */
    private function run(Request $request, callable $step): never
    {
        if (!(new StudentAuthService())->allowFrom($request->ip, 120)) {
            Response::error('Too many requests from this network. Try again after 15 minutes.', 429);
        }
        try {
            Response::json(['ok' => true] + $step(new PasswordRecoveryService()));
        } catch (RecoveryException $e) {
            Response::error($e->getMessage(), $e->status, $e->extra);
        } catch (RuntimeException $e) { // the code mail could not be sent, or a per-account send limit
            $limited = str_contains($e->getMessage(), 'short while ago');
            if (!$limited) {
                error_log('password recovery: ' . $e->getMessage()); // never the code, never the password
            }
            Response::error($limited ? 'A code was sent a moment ago. Please wait a minute before asking for another.' : 'We could not send the email right now. Please try again in a few minutes.', $limited ? 429 : 503);
        }
    }

    /** a missing mail setup is a server problem, said plainly (it says nothing about any account) */
    private function mailReady(): void
    {
        if (!Mailer::configured()) {
            Response::error('Password reset email is not set up on this server yet. Please contact your administrator.', 503, ['mail_not_configured' => true]);
        }
    }

    public function start(Request $request): never
    {
        $this->mailReady();
        $this->run($request, fn(PasswordRecoveryService $s) => $s->start($this->text($request, 'identifier', 120), $this->text($request, 'college_code', 10)));
    }

    public function resend(Request $request): never
    {
        $this->mailReady();
        $this->run($request, fn(PasswordRecoveryService $s) => $s->resend($this->text($request, 'token', 64)));
    }

    public function verify(Request $request): never
    {
        $this->run($request, fn(PasswordRecoveryService $s) => $s->verify($this->text($request, 'token', 64), $this->text($request, 'code', 6)));
    }

    public function reset(Request $request): never
    {
        $this->run($request, function (PasswordRecoveryService $s) use ($request) {
            $row = $s->reset($this->text($request, 'reset_token', 64), (string)$request->input('password', ''), (string)$request->input('confirm', ''));
            AuditLogger::log('auth.password.reset', 'users', (int)$row['user_id'], [], $row['college_id'] !== null ? (int)$row['college_id'] : null);
            return ['login_id' => $row['login_id']];
        });
    }
}
