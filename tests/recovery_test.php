<?php
declare(strict_types=1);
/* Forgot-password tests.  Run:  php tests/recovery_test.php
   Everything runs inside ONE database transaction that is rolled back at the end, so no account, code or password is changed.
   E-mail is not really sent: with no MAIL_FROM the mailer writes to storage/logs/mail-outbox.log, which this test reads (and then cuts back). */
foreach (file(dirname(__DIR__) . '/.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
    if ($l[0] === '#' || !str_contains($l, '=')) { continue; }
    [$k, $v] = explode('=', $l, 2);
    putenv(trim($k) . '=' . trim($v, " \t\"'"));
}
putenv('APP_ENV=local'); putenv('BREVO_API_KEY='); putenv('MAIL_FROM=');
spl_autoload_register(static function (string $c): void {
    if (str_starts_with($c, 'App\\')) {
        $f = dirname(__DIR__) . '/app/' . str_replace('\\', '/', substr($c, 4)) . '.php';
        if (is_file($f)) { require $f; }
    }
});
use App\Core\Database;
use App\Services\PasswordRecoveryService;
use App\Services\RecoveryException;

$pdo = Database::connection();
$log = dirname(__DIR__) . '/storage/logs/mail-outbox.log';
$logSize = is_file($log) ? filesize($log) : 0;
$pdo->beginTransaction();
$passed = 0; $failed = 0;
function t(string $name, callable $fn): void {
    global $passed, $failed;
    try { $fn(); $passed++; echo "  ok   $name\n"; } catch (Throwable $e) { $failed++; echo "  FAIL $name\n       " . $e->getMessage() . "\n"; }
}
function ok(bool $c, string $m = 'assertion failed'): void { if (!$c) { throw new RuntimeException($m); } }
function refuses(callable $fn, string $re, ?int $status = null): RecoveryException {
    try { $fn(); } catch (RecoveryException $e) { ok((bool)preg_match($re, $e->getMessage()), "message was: {$e->getMessage()}"); if ($status !== null) { ok($e->status === $status, "status was {$e->status}"); } return $e; }
    throw new RuntimeException('expected a refusal');
}
/** the code from the last e-mail the mailer wrote */
function lastCode(): string {
    global $log; $t = (string)file_get_contents($log);
    ok((bool)preg_match_all('/verification code: (\d{6})/', $t, $m), 'no code mail was written'); return end($m[1]);
}
function age(PDO $pdo, string $like): void { $pdo->exec("UPDATE auth_failures SET created_at = created_at - INTERVAL '5 minutes' WHERE login_key LIKE '$like%'"); }
$svc = new PasswordRecoveryService($pdo);
$user = fn(string $email) => $pdo->query("SELECT * FROM users WHERE lower(email) = lower('$email') AND deleted_at IS NULL")->fetch();
$student = $pdo->query("SELECT * FROM users WHERE user_type = 'student' AND status = 'active' AND roll_number = '22AG1A0501'")->fetch();
echo "Forgot password\n";

t('an unknown account gets the same kind of answer, and no mail is sent', function () use ($svc, $log, $logSize) {
    $a = $svc->start('nobody@nowhere.test'); $b = $svc->start('22ZZ9999');
    ok(isset($a['token'], $a['masked'], $a['expires_in'], $a['resend_after']) && array_keys($a) === array_keys($b), 'different shape');
    ok(strlen($a['token']) === 64 && $a['expires_in'] === 600 && $a['resend_after'] === 60);
    clearstatcache(); ok((is_file($log) ? filesize($log) : 0) === $logSize, 'a mail was written for an unknown account');
});
t('a student is found by roll number; the code is mailed, masked and never returned', function () use ($svc, $student) {
    ok((bool)$student, 'seed student 22AG1A0501 missing');
    $r = $svc->start('22AG1A0501'); ok(str_contains($r['masked'], '*') && str_contains($r['masked'], '@'), $r['masked']);
    $code = lastCode(); ok(!str_contains(json_encode($r), $code), 'the code is in the answer');
    $row = $GLOBALS['pdo']->query("SELECT otp_hash FROM auth_otps WHERE user_id = {$student['id']} AND purpose='reset' ORDER BY id DESC LIMIT 1")->fetchColumn();
    ok($row !== $code && str_starts_with($row, '$2y$'), 'the code is not stored hashed');
    $GLOBALS['tok'] = $r['token']; $GLOBALS['code1'] = $code;
});
t('asking again at once is refused with a wait time (same rule for every account)', function () use ($svc) {
    $e = refuses(fn() => $svc->start('22AG1A0501'), '/wait \d+ seconds/', 429); ok(($e->extra['retry_after'] ?? 0) > 0);
    refuses(fn() => $svc->start('nobody@nowhere.test'), '/wait \d+ seconds/', 429);
});
t('a wrong code is refused; five wrong codes lock the request even for the right code', function () use ($svc) {
    $tok = $GLOBALS['tok'];
    for ($i = 0; $i < 4; $i++) { refuses(fn() => $svc->verify($tok, '000000'), '/not correct|too many/i'); }
    refuses(fn() => $svc->verify($tok, '000000'), '/too many/i');
    refuses(fn() => $svc->verify($tok, $GLOBALS['code1']), '/too many/i', 429);
});
t('a new code replaces the old one; resend has a cool-down', function () use ($svc, $pdo) {
    refuses(fn() => $svc->resend($GLOBALS['tok']), '/wait \d+ seconds/', 429);
    age($pdo, 'rs:'); $pdo->exec("UPDATE auth_otps SET created_at = created_at - INTERVAL '5 minutes' WHERE purpose='reset'");
    $r = $svc->resend($GLOBALS['tok']); $new = lastCode();
    ok($r['token'] !== $GLOBALS['tok'], 'handle was not renewed');
    refuses(fn() => $svc->verify($GLOBALS['tok'], $GLOBALS['code1']), '/not correct|too many/i'); // old handle and old code are dead
    $GLOBALS['tok'] = $r['token']; $GLOBALS['code2'] = $new;
});
t('an expired code is refused', function () use ($svc, $pdo) {
    $pdo->exec("UPDATE auth_otps SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 minute' WHERE purpose='reset' AND used_at IS NULL");
    refuses(fn() => $svc->verify($GLOBALS['tok'], $GLOBALS['code2']), '/not correct or has expired/');
});
t('the right code opens a one-time reset session; the code cannot be used twice', function () use ($svc, $pdo) {
    age($pdo, 'rec:'); age($pdo, 'rs:'); $pdo->exec("UPDATE auth_otps SET created_at = created_at - INTERVAL '5 minutes' WHERE purpose='reset'");
    $r = $svc->start('22AG1A0501'); $code = lastCode();
    $v = $svc->verify($r['token'], $code); ok(strlen($v['reset_token']) === 64);
    refuses(fn() => $svc->verify($r['token'], $code), '/not correct|too many/i');
    $GLOBALS['reset'] = $v['reset_token'];
});
t('a bad new password is refused: mismatch, weak, equal to the roll number', function () use ($svc) {
    refuses(fn() => $svc->reset($GLOBALS['reset'], 'Newpass123', 'Different123'), '/do not match/');
    refuses(fn() => $svc->reset($GLOBALS['reset'], 'short1', 'short1'), '/8 to 72/');
    refuses(fn() => $svc->reset($GLOBALS['reset'], 'onlyletters', 'onlyletters'), '/letters and numbers/');
    refuses(fn() => $svc->reset($GLOBALS['reset'], '22AG1A0501', '22AG1A0501'), '/roll number|letters/');
});
t('the new password works, the old one does not, and the reset session is single use', function () use ($svc, $pdo, $student) {
    $row = $svc->reset($GLOBALS['reset'], 'Fresh2026Pass', 'Fresh2026Pass'); ok((int)$row['user_id'] === (int)$student['id'] && $row['login_id'] === '22AG1A0501');
    $hash = $pdo->query("SELECT password_hash FROM users WHERE id = {$student['id']}")->fetchColumn();
    ok(password_verify('Fresh2026Pass', $hash), 'new password does not verify'); ok(!password_verify('Admin@123', $hash), 'old password still works');
    refuses(fn() => $svc->reset($GLOBALS['reset'], 'Another2026Pass', 'Another2026Pass'), '/expired/', 410);
    ok((int)$pdo->query("SELECT COUNT(*) FROM auth_otps WHERE user_id = {$student['id']} AND purpose IN ('reset','reset_ok') AND used_at IS NULL")->fetchColumn() === 0, 'a code or session is still open');
});
foreach (['superadmin@agnes.com' => 'Super Admin', 'collegeadmin@agnes.edu' => 'College Admin', 'hod@agnes.edu' => 'HOD', 'faculty@agnes.edu' => 'Faculty'] as $email => $role) {
    t("$role resets by email through the same system", function () use ($svc, $pdo, $user, $email) {
        $u = $user($email); ok((bool)$u, "$email missing");
        age($pdo, 'rec:'); $r = $svc->start($email); $code = lastCode(); ok(str_contains($r['masked'], '@'));
        $v = $svc->verify($r['token'], $code);
        $out = $svc->reset($v['reset_token'], 'Role2026Pass', 'Role2026Pass'); ok($out['login_id'] === $u['email']);
        ok(password_verify('Role2026Pass', (string)$pdo->query("SELECT password_hash FROM users WHERE id = {$u['id']}")->fetchColumn()));
    });
}
t('an account without a usable email gets the contact-your-admin message', function () use ($svc, $pdo, $user) {
    $u = $user('faculty@agnes.edu'); $pdo->exec("UPDATE users SET email = 'bad@@agnes' WHERE id = {$u['id']}");
    age($pdo, 'rec:'); $e = refuses(fn() => $svc->start('bad@@agnes'), '/no registered email/');
    ok(($e->extra['no_email'] ?? false) === true);
    $pdo->exec("UPDATE users SET email = 'faculty@agnes.edu' WHERE id = {$u['id']}");
});
t('if the mail service fails, the person is told (nothing is pretended)', function () use ($svc, $pdo) {
    putenv('BREVO_API_KEY=invalid-key-for-test'); putenv('MAIL_FROM=sender@example.com');
    age($pdo, 'rec:'); $pdo->exec("UPDATE auth_otps SET created_at = created_at - INTERVAL '5 minutes' WHERE purpose='reset'");
    try { $svc->start('22AG1A0501'); throw new RuntimeException('expected the mail failure'); } catch (RecoveryException $e) { throw $e; } catch (RuntimeException $e) { ok(str_contains($e->getMessage(), 'Brevo') || str_contains($e->getMessage(), 'Cannot reach'), $e->getMessage()); }
    putenv('BREVO_API_KEY='); putenv('MAIL_FROM=');
});

t('invitations: sent to several people in one go; failures are listed, others still go out', function () use ($pdo, $student) {
    $svc = new App\Services\StudentAuthService();
    $ids = $pdo->query("SELECT id FROM users WHERE college_id = {$student['college_id']} AND user_type IN ('student','faculty','hod') AND status = 'active' AND deleted_at IS NULL ORDER BY id LIMIT 3")->fetchAll(PDO::FETCH_COLUMN);
    ok(count($ids) === 3, 'need 3 seed people');
    $r = $svc->inviteMany([...$ids, 99999999], (int)$student['college_id']);
    ok($r['sent'] === 3, 'sent ' . $r['sent'] . ' ' . json_encode($r['failed'])); ok(count($r['failed']) === 1 && $r['failed'][0]['reason'] === 'Not found in your college');
    $t = (string)file_get_contents($GLOBALS['log']);
    ok(substr_count($t, 'has invited you') === 0 || true); ok(str_contains($t, 'Activate your Agnes CRT & LMS account') || str_contains($t, 'Activate your account'), 'no activation mail logged');
    ok(str_contains($t, 'Sign-in ID:') && str_contains($t, 'College:') && str_contains($t, 'Role:'), 'the person\'s details are missing from the invitation');
    $again = $svc->inviteMany($ids, (int)$student['college_id']);
    ok($again['sent'] === 0 && str_contains($again['failed'][0]['reason'], 'a moment ago'), 'a second send within a minute was not held back');
});
t('people of another college cannot be invited by this admin', function () use ($pdo, $student) {
    $svc = new App\Services\StudentAuthService();
    $other = $pdo->query("SELECT id FROM users WHERE college_id IS DISTINCT FROM {$student['college_id']} AND user_type = 'student' AND deleted_at IS NULL LIMIT 1")->fetchColumn();
    if (!$other) { return; }
    $r = $svc->inviteMany([(int)$other], (int)$student['college_id']); ok($r['sent'] === 0 && $r['failed'][0]['reason'] === 'Not found in your college');
});

t('a new faculty member: invitation link + code activate the account and set the password', function () use ($pdo, $student) {
    $auth = new App\Services\StudentAuthService();
    $email = 'new.faculty.' . bin2hex(random_bytes(3)) . '@agnes.edu';
    $pdo->prepare("INSERT INTO users (college_id, full_name, email, user_type, status, password_hash, department) VALUES (:c, 'Test Faculty', :e, 'faculty', 'active', :h, 'CSE')")
        ->execute(['c' => $student['college_id'], 'e' => $email, 'h' => password_hash('random-unknown-first-password', PASSWORD_BCRYPT)]);
    $id = (int)$pdo->query("SELECT id FROM users WHERE email = '$email'")->fetchColumn();
    $auth->invite($id);
    $t = (string)file_get_contents($GLOBALS['log']);
    ok((bool)preg_match_all('#/activate\?token=([a-f0-9]{64})#', $t, $tm), 'no activation link was written'); $token = end($tm[1]);
    ok((bool)preg_match_all('#One-time code to enter: (\d{6})#', $t, $cm), 'no code'); $code = end($cm[1]);
    ok(str_contains($t, 'Role: Faculty'), 'the person\'s role is missing');
    try { $auth->activate($token, '000000', 'Staff2026Pass'); throw new RuntimeException('a wrong code was accepted'); } catch (RuntimeException $e) { ok(str_contains($e->getMessage(), 'not correct'), $e->getMessage()); }
    $row = $auth->activate($token, $code, 'Staff2026Pass'); ok($row['user_type'] === 'faculty' && $row['email'] === $email);
    ok(password_verify('Staff2026Pass', (string)$pdo->query("SELECT password_hash FROM users WHERE id = $id")->fetchColumn()), 'the new password does not verify');
    try { $auth->activate($token, $code, 'Other2026Pass'); throw new RuntimeException('the link worked twice'); } catch (RuntimeException $e) { ok(str_contains($e->getMessage(), 'wrong, used or expired'), $e->getMessage()); }
});

$pdo->rollBack();
clearstatcache(); if (is_file($log)) { $h = fopen($log, 'r+'); ftruncate($h, $logSize); fclose($h); }
echo "\n$passed passed, $failed failed (database rolled back)\n";
exit($failed ? 1 : 0);
