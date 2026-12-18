<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\Mailer;
use PDO;
use RuntimeException;

/** Students sign in with their roll number. They choose their password through an e-mailed link and one-time code. */
final class StudentAuthService
{
    private const ACTIVATE_HOURS = 48;
    private const RESET_MINUTES = 10;
    private const CODE_TRIES = 5;

    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = Database::connection();
    }

    /** active students with this roll number (more than one only if two colleges use the same number) */
    public function findByRoll(string $roll, string $collegeCode = ''): array
    {
        $sql = "SELECT u.*, c.name AS college_name, c.code AS college_code FROM users u JOIN colleges c ON c.id = u.college_id
                WHERE u.user_type = 'student' AND u.status = 'active' AND u.deleted_at IS NULL AND lower(btrim(u.roll_number)) = lower(:r)";
        $args = ['r' => trim($roll)];
        if (trim($collegeCode) !== '') {
            $sql .= ' AND upper(c.code) = upper(:c)';
            $args['c'] = trim($collegeCode);
        }
        $st = $this->pdo->prepare($sql . ' ORDER BY u.id LIMIT 10');
        $st->execute($args);
        return $st->fetchAll();
    }

    public function passwordProblem(string $password, string $roll): string
    {
        $min = (int)($this->pdo->query("SELECT setting_value FROM platform_settings WHERE setting_key = 'security.password_min_length'")->fetchColumn() ?: 8);
        if (strlen($password) < $min || strlen($password) > 72 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
            return "The password needs $min to 72 characters, with letters and numbers";
        }
        return strcasecmp($password, trim($roll)) === 0 ? 'The password cannot be your roll number' : '';
    }

    /** where the code goes: the personal e-mail when there is one, otherwise the e-mail on the account */
    public function contact(array $user): string
    {
        $extra = json_decode((string)($user['extra'] ?? ''), true) ?: [];
        $personal = trim((string)($user['personal_email'] ?? $extra['personal_email'] ?? ''));
        return filter_var($personal, FILTER_VALIDATE_EMAIL) ? $personal : (string)$user['email'];
    }

    public static function mask(string $email): string
    {
        [$name, $domain] = explode('@', $email . '@', 3);
        return substr($name, 0, 2) . str_repeat('*', max(2, strlen($name) - 2)) . '@' . $domain;
    }

    /** a new code (and, for activation, a link). Returns [delivery ('accepted' by Brevo, or 'logged'), masked address]; refuses to be used as a mail flood */
    public function issue(array $user, string $purpose): array
    {
        $to = $this->contact($user);
        $st = $this->pdo->prepare("SELECT COUNT(*) FILTER (WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '60 seconds') AS recent,
                COUNT(*) AS hour FROM auth_otps WHERE user_id = :u AND purpose = :p AND created_at > CURRENT_TIMESTAMP - INTERVAL '1 hour'");
        $st->execute(['u' => $user['id'], 'p' => $purpose]);
        $n = $st->fetch();
        if ((int)$n['recent'] > 0 || (int)$n['hour'] >= 5) {
            throw new RuntimeException('A code was sent a short while ago. Please wait a minute and check the e-mail.');
        }
        $code = (string)random_int(100000, 999999);
        $token = bin2hex(random_bytes(32)); // activation: the link; reset: the recovery handle the browser holds (stored only as a hash)
        $life = $purpose === 'activate' ? self::ACTIVATE_HOURS . ' hours' : self::RESET_MINUTES . ' minutes';
        $this->pdo->prepare('UPDATE auth_otps SET used_at = CURRENT_TIMESTAMP WHERE user_id = :u AND purpose = :p AND used_at IS NULL')
            ->execute(['u' => $user['id'], 'p' => $purpose]);
        $this->pdo->prepare("INSERT INTO auth_otps (user_id, purpose, otp_hash, token_hash, expires_at) VALUES (:u, :p, :o, :t, CURRENT_TIMESTAMP + INTERVAL '$life')")
            ->execute(['u' => $user['id'], 'p' => $purpose, 'o' => password_hash($code, PASSWORD_BCRYPT), 't' => $token ? hash('sha256', $token) : null]);

        $base = $this->siteUrl();
        $facts = $this->facts($user);
        if ($purpose === 'activate') {
            $by = PHP_SAPI === 'cli' ? '' : (\App\Core\Auth::user()['full_name'] ?? ''); // the College Admin or Super Admin who pressed "send"
            [$subject, $text, $html] = MailTemplate::activation((string)$user['full_name'], $facts, "$base/activate?token=$token", $code, $life, (string)$by);
            return [Mailer::send($to, $subject, $text, $html)['delivery'], self::mask($to)];
        }
        [$subject, $text, $html] = MailTemplate::resetCode((string)$user['full_name'], $code, self::RESET_MINUTES, array_intersect_key($facts, array_flip(['College', 'Sign-in ID', 'Role'])));
        return [Mailer::send($to, $subject, $text, $html)['delivery'], self::mask($to), $token];
    }

    /** the website address put into e-mailed links. In production only FRONTEND_URL is used. While developing, the address the person who pressed
        "send" is browsing from (localhost or a private network address) wins, so links still work when the computer's network address changes. */
    private function siteUrl(): string
    {
        $env = rtrim((string)(getenv('FRONTEND_URL') ?: 'http://localhost:5173'), '/');
        if (getenv('APP_ENV') === 'production' || PHP_SAPI === 'cli') {
            return $env;
        }
        $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
        $host = (string)parse_url($origin, PHP_URL_HOST);
        $scheme = (string)parse_url($origin, PHP_URL_SCHEME);
        if (in_array($scheme, ['http', 'https'], true) && preg_match('/^(localhost|127(\.\d+){3}|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2})$/', $host)) {
            return rtrim($origin, '/');
        }
        return $env;
    }

    private const ROLE_WORD = ['student' => 'Student', 'faculty' => 'Faculty / Trainer', 'hod' => 'Head of Department', 'college_admin' => 'College Admin', 'super_admin' => 'Platform Administrator'];

    /** the person's own details for e-mails (label => value): who they are, where, and what to sign in with */
    private function facts(array $user): array
    {
        $college = $batch = '';
        if (!empty($user['college_id'])) {
            $st = $this->pdo->prepare('SELECT name FROM colleges WHERE id = :id');
            $st->execute(['id' => $user['college_id']]);
            $college = (string)$st->fetchColumn();
        }
        if (!empty($user['batch_id'])) {
            $st = $this->pdo->prepare('SELECT name FROM batches WHERE id = :id');
            $st->execute(['id' => $user['batch_id']]);
            $batch = (string)$st->fetchColumn();
        }
        $student = $user['user_type'] === 'student';
        return [
            'Name' => (string)$user['full_name'],
            'Role' => self::ROLE_WORD[$user['user_type']] ?? ucfirst((string)$user['user_type']),
            'College' => $college,
            'Department' => (string)($user['department'] ?? ''),
            'Batch' => $batch,
            'Sign-in ID' => $student ? (string)$user['roll_number'] : (string)$user['email'],
        ];
    }

    /** College Admin: invite several people in one go. Returns ['sent' => n, 'failed' => [['id', 'name', 'reason']]]; one failure never stops the rest. */
    public function inviteMany(array $ids, int $collegeId): array
    {
        $out = ['sent' => 0, 'failed' => []];
        foreach (array_slice(array_values(array_unique(array_map('intval', $ids))), 0, 30) as $id) {
            $st = $this->pdo->prepare("SELECT id, full_name FROM users WHERE id = :id AND college_id = :c AND user_type IN ('student', 'faculty', 'hod') AND status IN ('active', 'invited') AND deleted_at IS NULL");
            $st->execute(['id' => $id, 'c' => $collegeId]);
            $u = $st->fetch();
            if (!$u) { $out['failed'][] = ['id' => $id, 'name' => '', 'reason' => 'Not found in your college']; continue; }
            try {
                $this->invite($id);
                $out['sent']++;
            } catch (RuntimeException $e) {
                $why = $e->getMessage();
                $out['failed'][] = ['id' => $id, 'name' => (string)$u['full_name'], 'reason' => str_contains($why, 'short while ago') ? 'Invited a moment ago (wait a minute)' : (str_contains($why, 'no roll number') ? 'No roll number or inactive' : (str_contains($why, 'Invalid e-mail') ? 'No valid email address on the account' : mb_substr($why, 0, 120)))];
            }
        }
        return $out;
    }

    public function invite(int $userId): array
    {
        $st = $this->pdo->prepare("SELECT * FROM users WHERE id = :id AND status IN ('active', 'invited') AND deleted_at IS NULL");
        $st->execute(['id' => $userId]);
        $user = $st->fetch();
        if (!$user || ($user['user_type'] === 'student' && trim((string)$user['roll_number']) === '')) {
            throw new RuntimeException('This account is not active, or the student has no roll number');
        }
        return $this->issue($user, 'activate');
    }

    /** checks a code against one stored request; a wrong code counts towards the limit */
    private function useCode(array $row, string $code, string $password, string $roll): void
    {
        if ((int)$row['attempts'] >= self::CODE_TRIES) {
            throw new RuntimeException('Too many wrong codes. Ask for a new one.');
        }
        if (!password_verify(trim($code), (string)$row['otp_hash'])) {
            $this->pdo->prepare('UPDATE auth_otps SET attempts = attempts + 1 WHERE id = :id')->execute(['id' => $row['id']]);
            $left = max(0, self::CODE_TRIES - (int)$row['attempts'] - 1);
            throw new RuntimeException('The code is not correct. Use the code from the same e-mail as this link (' . $left . ' ' . ($left === 1 ? 'try' : 'tries') . ' left).');
        }
        if ($problem = $this->passwordProblem($password, $roll)) {
            throw new RuntimeException($problem);
        }
        $done = $this->pdo->prepare('UPDATE auth_otps SET used_at = CURRENT_TIMESTAMP WHERE id = :id AND used_at IS NULL');
        $done->execute(['id' => $row['id']]);
        if ($done->rowCount() !== 1) {
            throw new RuntimeException('This code was already used');
        }
        $this->pdo->prepare('UPDATE users SET password_hash = :h, status = \'active\', updated_at = CURRENT_TIMESTAMP WHERE id = :id')
            ->execute(['h' => password_hash($password, PASSWORD_BCRYPT), 'id' => $row['user_id']]);
    }

    private const OPEN = "SELECT o.*, u.roll_number, u.email, u.user_type FROM auth_otps o JOIN users u ON u.id = o.user_id
        WHERE o.used_at IS NULL AND o.expires_at > CURRENT_TIMESTAMP AND u.status IN ('active', 'invited') AND u.deleted_at IS NULL AND o.purpose = ";

    public function activate(string $token, string $code, string $password): array
    {
        $st = $this->pdo->prepare(self::OPEN . "'activate' AND o.token_hash = :t");
        $st->execute(['t' => hash('sha256', $token)]);
        if (!$row = $st->fetch()) {
            throw new RuntimeException('This activation link is wrong, used or expired. Ask your college to send a new one.');
        }
        $this->useCode($row, $code, $password, (string)$row['roll_number']);
        return $row;
    }

    /* staff and admins: the same code by e-mail, found by their sign-in address */
    public function findByEmail(string $email): ?array
    {
        $st = $this->pdo->prepare("SELECT * FROM users WHERE lower(email) = lower(:e) AND user_type <> 'student' AND status IN ('active', 'invited') AND deleted_at IS NULL ORDER BY id LIMIT 1");
        $st->execute(['e' => trim($email)]);
        return $st->fetch() ?: null;
    }

    /* a flood cap: at most $max code and reset requests from one address in 15 minutes. Behind a proxy (as in development) everyone
       shares one address, so it is deliberately high; the limits per account and per code are the strict ones. */
    public function allowFrom(string $ip, int $max = 300): bool
    {
        $key = mb_substr('ip:' . $ip, 0, 120);
        $st = $this->pdo->prepare("SELECT COUNT(*) FROM auth_failures WHERE login_key = :k AND created_at > CURRENT_TIMESTAMP - INTERVAL '15 minutes'");
        $st->execute(['k' => $key]);
        if ((int)$st->fetchColumn() >= $max) {
            return false;
        }
        $this->pdo->prepare('INSERT INTO auth_failures (login_key) VALUES (:k)')->execute(['k' => $key]);
        return true;
    }

    /* ---------------- repeated wrong passwords lock the roll number for 15 minutes ---------------- */
    private function key(string $roll, string $collegeCode): string
    {
        return mb_substr('roll:' . mb_strtolower(trim($roll)) . ':' . mb_strtoupper(trim($collegeCode)), 0, 120);
    }

    private int $recentFailures = -1; // set by isLocked(), so a clean sign-in needs no DELETE

    public function isLocked(string $roll, string $collegeCode): bool
    {
        /* the limit and the recent failures in ONE round trip (each one costs ~0.15 s to the cloud database) */
        $st = $this->pdo->prepare("SELECT (SELECT setting_value FROM platform_settings WHERE setting_key = 'security.login_attempts_before_lock') AS lim,
            (SELECT COUNT(*) FROM auth_failures WHERE login_key = :k AND created_at > CURRENT_TIMESTAMP - INTERVAL '15 minutes') AS n");
        $st->execute(['k' => $this->key($roll, $collegeCode)]);
        $r = $st->fetch();
        $this->recentFailures = (int)$r['n'];
        return $this->recentFailures >= max(3, (int)$r['lim'] ?: 5); // unset or non-numeric limit = 5
    }

    public function noteFailure(string $roll, string $collegeCode): void
    {
        $this->pdo->prepare('INSERT INTO auth_failures (login_key) VALUES (:k)')->execute(['k' => $this->key($roll, $collegeCode)]);
    }

    public function clearFailures(string $roll, string $collegeCode): void
    {
        if ($this->recentFailures === 0) return; // nothing was recorded in the last 15 minutes
        $this->pdo->prepare('DELETE FROM auth_failures WHERE login_key = :k')->execute(['k' => $this->key($roll, $collegeCode)]);
    }
}
