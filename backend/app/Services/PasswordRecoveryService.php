<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use PDO;
use RuntimeException;

/** A refusal the browser can show as it is. status: the HTTP code; extra: more fields for the JSON answer. */
final class RecoveryException extends RuntimeException
{
    public function __construct(string $message, public readonly int $status = 422, public readonly array $extra = [])
    {
        parent::__construct($message);
    }
}

/**
 * One password recovery for every role (student, faculty, HOD, College Admin, Super Admin):
 *   start  → the account is found by e-mail address or roll number (+ college code if two colleges share the roll number),
 *            a 6-digit code is e-mailed to the address on the account, the browser gets a recovery handle and the masked address
 *   verify → handle + code → a one-time reset authorisation (10 minutes)
 *   reset  → reset authorisation + new password
 * Codes and handles are stored only as hashes. A code lives 10 minutes, allows 5 wrong tries and is replaced by a newer one.
 * Unknown accounts get an answer of the same shape and timing rules, so the screens do not reveal which accounts exist.
 */
final class PasswordRecoveryService
{
    public const CODE_MINUTES = 10;
    public const RESEND_SECONDS = 60;
    public const VERIFY_TRIES = 5;
    private const RESET_WINDOW_MINUTES = 10;

    private PDO $pdo;
    private StudentAuthService $auth;

    public function __construct(?PDO $pdo = null)
    {
        $this->pdo = $pdo ?? Database::connection();
        $this->auth = new StudentAuthService();
    }

    private static function h(string $v): string
    {
        return hash('sha256', $v);
    }

    /* ---- small counters kept in auth_failures (the same table the login lock uses) ---- */
    private function count(string $key, int $seconds): int
    {
        $st = $this->pdo->prepare("SELECT COUNT(*) FROM auth_failures WHERE login_key = :k AND created_at > CURRENT_TIMESTAMP - (CAST(:s AS integer) * INTERVAL '1 second')");
        $st->execute(['k' => $key, 's' => $seconds]);
        return (int)$st->fetchColumn();
    }

    private function note(string $key): void
    {
        $this->pdo->prepare('INSERT INTO auth_failures (login_key) VALUES (:k)')->execute(['k' => mb_substr($key, 0, 120)]);
    }

    private function wait(string $key, int $seconds): int
    {
        $st = $this->pdo->prepare("SELECT GREATEST(0, CEIL(EXTRACT(EPOCH FROM (MAX(created_at) + (CAST(:s AS integer) * INTERVAL '1 second') - CURRENT_TIMESTAMP)))) FROM auth_failures WHERE login_key = :k");
        $st->execute(['k' => $key, 's' => $seconds]);
        return (int)$st->fetchColumn();
    }

    /** the answer for an account that does not exist: same shape, a believable masked address, a handle that matches nothing */
    private function decoy(string $identifier): array
    {
        $domains = ['gmail.com', 'yahoo.com', 'outlook.com'];
        $seed = hexdec(substr(self::h(mb_strtolower($identifier) . (string)getenv('APP_NAME')), 0, 8));
        $name = str_contains($identifier, '@') ? explode('@', $identifier)[0] : 'user' . ($seed % 100);
        $masked = StudentAuthService::mask(substr(preg_replace('/[^a-z0-9._-]/i', '', $name) . 'xxxx', 0, max(4, strlen($name))) . '@' . $domains[$seed % 3]);
        return ['token' => bin2hex(random_bytes(32)), 'masked' => $masked];
    }

    private function answer(string $token, string $masked): array
    {
        return ['token' => $token, 'masked' => $masked, 'expires_in' => self::CODE_MINUTES * 60, 'resend_after' => self::RESEND_SECONDS];
    }

    /** Step 1 + 2: find the account and e-mail the code */
    public function start(string $identifier, string $collegeCode = ''): array
    {
        $identifier = trim($identifier);
        if ($identifier === '' || mb_strlen($identifier) > 120) {
            throw new RecoveryException('Enter your registered email address or roll number');
        }
        $key = 'rec:' . self::h(mb_strtolower($identifier) . '|' . strtoupper(trim($collegeCode)));
        if (($left = $this->wait($key, self::RESEND_SECONDS)) > 0) { // the same for existing and unknown accounts
            throw new RecoveryException("Please wait $left seconds before asking for another code.", 429, ['retry_after' => $left]);
        }
        $this->note($key);

        if (str_contains($identifier, '@')) {
            $user = $this->auth->findByEmail($identifier);
        } else {
            $matches = $this->auth->findByRoll($identifier, $collegeCode);
            if (count($matches) > 1) {
                throw new RecoveryException('This roll number is used by more than one college. Enter your college code too.', 409, ['need_college_code' => true]);
            }
            $user = $matches[0] ?? null;
        }
        if (!$user) {
            $d = $this->decoy($identifier . '|' . strtoupper(trim($collegeCode)));
            $this->note('rs:' . self::h($d['token']));
            return $this->answer($d['token'], $d['masked']);
        }
        if (!filter_var($this->auth->contact($user), FILTER_VALIDATE_EMAIL)) {
            throw new RecoveryException('This account has no registered email address. Please contact your College Admin or Agnes support to reset your password.', 422, ['no_email' => true]);
        }
        [, $masked, $token] = $this->auth->issue($user, 'reset');
        $this->note('rs:' . self::h($token)); // the resend cool-down starts now
        return $this->answer($token, $masked);
    }

    /** a code was asked for again: the old one stops working, a new handle is returned */
    public function resend(string $token): array
    {
        $key = 'rs:' . self::h($token);
        if (($left = $this->wait($key, self::RESEND_SECONDS)) > 0) {
            throw new RecoveryException("Please wait $left seconds before asking for another code.", 429, ['retry_after' => $left]);
        }
        $st = $this->pdo->prepare("SELECT o.user_id FROM auth_otps o WHERE o.purpose = 'reset' AND o.token_hash = :t AND o.created_at > CURRENT_TIMESTAMP - INTERVAL '1 hour' ORDER BY o.id DESC LIMIT 1");
        $st->execute(['t' => self::h($token)]);
        $uid = $st->fetchColumn();
        if (!$uid) { // unknown handle (or an unknown account): behave exactly the same
            $d = $this->decoy($token);
            $this->note('rs:' . self::h($d['token']));
            return $this->answer($d['token'], $d['masked']);
        }
        $u = $this->pdo->prepare("SELECT * FROM users WHERE id = :id AND status IN ('active','invited') AND deleted_at IS NULL");
        $u->execute(['id' => $uid]);
        if (!$user = $u->fetch()) {
            throw new RecoveryException('This recovery request is no longer valid. Start again.', 410);
        }
        [, $masked, $new] = $this->auth->issue($user, 'reset');
        $this->note('rs:' . self::h($new));
        return $this->answer($new, $masked);
    }

    /** Step 3: the 6-digit code. Returns a one-time reset authorisation. */
    public function verify(string $token, string $code): array
    {
        $code = trim($code);
        if (!preg_match('/^\d{6}$/', $code)) {
            throw new RecoveryException('Enter the 6-digit code');
        }
        $fails = 'vf:' . self::h($token);
        if ($this->count($fails, 900) >= self::VERIFY_TRIES) {
            throw new RecoveryException('Too many wrong codes. Ask for a new code.', 429, ['locked' => true]);
        }
        $st = $this->pdo->prepare("SELECT * FROM auth_otps WHERE purpose = 'reset' AND token_hash = :t AND used_at IS NULL AND expires_at > CURRENT_TIMESTAMP ORDER BY id DESC LIMIT 1");
        $st->execute(['t' => self::h($token)]);
        $row = $st->fetch();
        if (!$row || (int)$row['attempts'] >= self::VERIFY_TRIES || !password_verify($code, (string)$row['otp_hash'])) {
            $this->note($fails);
            if ($row) {
                $this->pdo->prepare('UPDATE auth_otps SET attempts = attempts + 1 WHERE id = :id')->execute(['id' => $row['id']]);
            }
            throw new RecoveryException(($row && (int)$row['attempts'] + 1 >= self::VERIFY_TRIES) || $this->count($fails, 900) >= self::VERIFY_TRIES
                ? 'Too many wrong codes. Ask for a new code.' : 'The code is not correct or has expired.');
        }
        $done = $this->pdo->prepare('UPDATE auth_otps SET used_at = CURRENT_TIMESTAMP WHERE id = :id AND used_at IS NULL'); // single use
        $done->execute(['id' => $row['id']]);
        if ($done->rowCount() !== 1) {
            throw new RecoveryException('The code is not correct or has expired.');
        }
        $reset = bin2hex(random_bytes(32));
        $this->pdo->prepare("INSERT INTO auth_otps (user_id, purpose, otp_hash, token_hash, expires_at) VALUES (:u, 'reset_ok', 'verified', :t, CURRENT_TIMESTAMP + INTERVAL '" . self::RESET_WINDOW_MINUTES . " minutes')")
            ->execute(['u' => $row['user_id'], 't' => self::h($reset)]);
        return ['reset_token' => $reset, 'expires_in' => self::RESET_WINDOW_MINUTES * 60];
    }

    /** Step 4: the new password. Returns the account row for the audit log. */
    public function reset(string $resetToken, string $password, string $confirm): array
    {
        $st = $this->pdo->prepare("SELECT o.id, o.user_id, u.user_type, u.roll_number, u.email, u.college_id FROM auth_otps o JOIN users u ON u.id = o.user_id
            WHERE o.purpose = 'reset_ok' AND o.token_hash = :t AND o.used_at IS NULL AND o.expires_at > CURRENT_TIMESTAMP AND u.status IN ('active','invited') AND u.deleted_at IS NULL");
        $st->execute(['t' => self::h($resetToken)]);
        if (!$row = $st->fetch()) {
            throw new RecoveryException('This reset session has expired. Start again.', 410, ['expired' => true]);
        }
        if ($password !== $confirm) {
            throw new RecoveryException('The two passwords do not match');
        }
        if ($problem = $this->auth->passwordProblem($password, (string)$row['roll_number'])) {
            throw new RecoveryException($problem);
        }
        $done = $this->pdo->prepare('UPDATE auth_otps SET used_at = CURRENT_TIMESTAMP WHERE id = :id AND used_at IS NULL');
        $done->execute(['id' => $row['id']]);
        if ($done->rowCount() !== 1) {
            throw new RecoveryException('This reset session has expired. Start again.', 410, ['expired' => true]);
        }
        $this->pdo->prepare("UPDATE users SET password_hash = :h, status = 'active', updated_at = CURRENT_TIMESTAMP WHERE id = :id")
            ->execute(['h' => password_hash($password, PASSWORD_BCRYPT), 'id' => $row['user_id']]);
        $this->pdo->prepare("UPDATE auth_otps SET used_at = CURRENT_TIMESTAMP WHERE user_id = :u AND purpose IN ('reset', 'reset_ok') AND used_at IS NULL")->execute(['u' => $row['user_id']]); // nothing else stays usable
        if ($row['user_type'] === 'student') {
            $this->auth->clearFailures((string)$row['roll_number'], '');
        }
        return $row + ['login_id' => $row['user_type'] === 'student' ? $row['roll_number'] : $row['email']];
    }
}
