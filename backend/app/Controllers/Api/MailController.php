<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\AuditLogger;
use App\Core\Auth;
use App\Core\Mailer;
use App\Core\Request;
use App\Core\Response;
use App\Services\StudentAuthService;
use RuntimeException;

/** Super Admin: the account e-mails are sent from, a test message, and invitations to College Admins. */
final class MailController
{
    private function superOnly(): void
    {
        if ((Auth::user()['user_type'] ?? '') !== 'super_admin') {
            Response::error('Only the Super Admin can do this', 403);
        }
    }

    /** never returns the API key */
    public function show(Request $request): never
    {
        $this->superOnly();
        Response::json(['ok' => true, 'configured' => Mailer::configured(), 'from' => (string)getenv('MAIL_FROM')]);
    }

    public function test(Request $request): never
    {
        $this->superOnly();
        $to = trim((string)$request->input('to', ''));
        if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
            Response::error('Enter a valid e-mail address to send the test to', 422);
        }
        try {
            [$subject, $text, $html] = \App\Services\MailTemplate::test();
            $sent = Mailer::send($to, $subject, $text, $html);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), 422);
        }
        Response::json(['ok' => true] + $sent);
    }

    public function delivery(Request $request): never
    {
        $this->superOnly();
        $id = (string)$request->input('id', '');
        if ($id === '' || strlen($id) > 200) {
            Response::error('Send a test e-mail first', 422);
        }
        try {
            $status = Mailer::delivery($id);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), 422);
        }
        Response::json(['ok' => true, 'status' => $status]);
    }

    public function inviteAdmin(Request $request, array $params): never
    {
        $this->superOnly();
        $pdo = \App\Core\Database::connection();
        $st = $pdo->prepare("SELECT id FROM users WHERE college_id = :c AND user_type = 'college_admin' AND status IN ('active','invited') AND deleted_at IS NULL ORDER BY id LIMIT 1");
        $st->execute(['c' => (int)($params['id'] ?? 0)]);
        if (!$id = (int)$st->fetchColumn()) {
            Response::error('This college has no active College Admin', 404);
        }
        try {
            [$delivery, $to] = (new StudentAuthService())->invite($id);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), 422);
        }
        AuditLogger::log('auth.account.invite', 'users', $id);
        Response::json(['ok' => true, 'delivery' => $delivery, 'to' => $to]);
    }
}
