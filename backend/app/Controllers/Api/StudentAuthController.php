<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\AuditLogger;
use App\Core\Auth;
use App\Core\Csrf;
use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Services\StudentAuthService;
use RuntimeException;

final class StudentAuthController
{
    private function text(Request $request, string $key, int $max = 100): string
    {
        $v = $request->input($key, '');
        return is_scalar($v) ? mb_substr(trim((string)$v), 0, $max) : '';
    }

    private function limit(Request $request): void
    {
        if (!(new StudentAuthService())->allowFrom($request->ip)) {
            Response::error('Too many requests from this network. Try again after 15 minutes.', 429);
        }
    }

    public function login(Request $request): never
    {
        $roll = $this->text($request, 'roll_number', 40);
        $college = $this->text($request, 'college_code', 10);
        $password = is_string($request->input('password')) ? $request->input('password') : '';
        if ($roll === '' || $password === '') {
            Response::error('Enter your roll number and password', 422);
        }
        $service = new StudentAuthService();
        if ($service->isLocked($roll, $college)) {
            Response::error('Too many wrong attempts. Try again after 15 minutes, or use "Forgot password".', 429);
        }
        $matches = array_values(array_filter($service->findByRoll($roll, $college), fn($u) => password_verify($password, (string)$u['password_hash'])));
        if (!$matches) {
            $service->noteFailure($roll, $college);
            Response::error('Roll number or password is not correct', 401);
        }
        if (count($matches) > 1) {
            Response::json(['ok' => false, 'error' => 'Enter your college code as well', 'need_college_code' => true], 409);
        }
        $service->clearFailures($roll, $college);
        Auth::login($matches[0]);
        AuditLogger::log('auth.login', 'users', (int)$matches[0]['id']);
        Response::json(['ok' => true, 'user' => Auth::user(), 'csrf_token' => Csrf::token()]);
    }

    public function activate(Request $request): never
    {
        $this->limit($request);
        $this->finish(fn(StudentAuthService $s) => $s->activate($this->text($request, 'token', 64), $this->text($request, 'code', 6),
            (string)$request->input('password', '')), 'auth.account.activate');
    }

    private function finish(callable $step, string $action): never
    {
        try {
            $row = $step(new StudentAuthService());
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), 422);
        }
        AuditLogger::log($action, 'users', (int)$row['user_id']);
        Response::json(['ok' => true, 'login_id' => $row['user_type'] === 'student' ? $row['roll_number'] : $row['email']]);
    }

    /** College Admin: send (or send again) an activation e-mail to a student, trainer or HOD. The admin never sees the code or link. */
    public function invite(Request $request, array $params): never
    {
        $me = Auth::user();
        if (!$me || $me['user_type'] !== 'college_admin') { // students, faculty/trainers and HODs of their own college
            Response::error('Only the College Admin can send invitations', 403);
        }
        $id = (int)($params['id'] ?? 0);
        $st = Database::connection()->prepare("SELECT 1 FROM users WHERE id = :id AND college_id = :c AND user_type IN ('student', 'faculty', 'hod')");
        $st->execute(['id' => $id, 'c' => $me['college_id']]);
        if (!$st->fetchColumn()) {
            Response::error('Person not found in your college', 404);
        }
        try {
            [$delivery, $to] = (new StudentAuthService())->invite($id);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), 422);
        }
        AuditLogger::log('auth.account.invite', 'users', $id);
        Response::json(['ok' => true, 'delivery' => $delivery, 'to' => $to]);
    }

    /** College Admin: POST /api/users/invite-batch {ids: [...up to 30]}: invite many students, trainers or HODs; the screen sends bigger lists in chunks */
    public function inviteBatch(Request $request): never
    {
        $me = Auth::user();
        if (!$me || $me['user_type'] !== 'college_admin') {
            Response::error('Only the College Admin can send invitations', 403);
        }
        if (!\App\Core\Mailer::configured()) {
            Response::error('Email is not set up on this server yet. Please contact your administrator.', 503, ['mail_not_configured' => true]);
        }
        $ids = $request->input('ids');
        if (!is_array($ids) || !$ids) {
            Response::error('Choose who to invite', 422);
        }
        @set_time_limit(120);
        $r = (new StudentAuthService())->inviteMany($ids, (int)$me['college_id']);
        AuditLogger::log('auth.account.invite.batch', 'users', null, ['sent' => $r['sent'], 'failed' => count($r['failed'])]);
        Response::json(['ok' => true] + $r);
    }
}
