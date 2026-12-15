<?php
declare(strict_types=1);

$envFile = dirname(__DIR__) . '/.env';
if (is_file($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
            continue;
        }
        [$k, $v] = explode('=', $line, 2);
        putenv(trim($k) . '=' . trim($v, " \t\n\r\0\x0B\"'"));
    }
}

require dirname(__DIR__) . '/app/Core/Database.php';

$pdo = App\Core\Database::connection();

try {
    // 1. Ensure default college exists
    $cid = $pdo->query("SELECT id FROM colleges WHERE code = 'AGNES01' LIMIT 1")->fetchColumn();
    if (!$cid) {
        $stmt = $pdo->prepare("INSERT INTO colleges (code, name, email, status) VALUES ('AGNES01', 'Agnes Institute of Technology', 'admin@agnes.edu', 'active') RETURNING id");
        $stmt->execute();
        $cid = (int)$stmt->fetchColumn();

        $pdo->prepare("INSERT INTO license_quotas (college_id, max_students, max_faculty, max_admins) VALUES (:cid, 500, 50, 5) ON CONFLICT (college_id) DO NOTHING")->execute(['cid' => $cid]);
        $pdo->prepare("INSERT INTO subscriptions (college_id, plan_id, starts_at, ends_at, status) VALUES (:cid, 1, CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year', 'active')")->execute(['cid' => $cid]);
    }

    $hash = password_hash('Admin@123', PASSWORD_BCRYPT);
    $accounts = [
        ['super_admin', null, 'superadmin@agnes.com', 'Agnes Super Admin'],
        ['college_admin', $cid, 'collegeadmin@agnes.edu', 'College Admin'],
        ['hod', $cid, 'hod@agnes.edu', 'Department HOD'],
        ['faculty', $cid, 'faculty@agnes.edu', 'Faculty Trainer'],
        ['student', $cid, 'student@agnes.edu', 'Demo Student'],
    ];

    foreach ($accounts as [$role, $collegeId, $email, $name]) {
        $uid = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $uid->execute(['email' => $email]);
        $userId = $uid->fetchColumn();

        if (!$userId) {
            $ins = $pdo->prepare(
                "INSERT INTO users (college_id, email, password_hash, full_name, user_type, status)
                 VALUES (:cid, :email, :hash, :name, :ut, 'active') RETURNING id"
            );
            $ins->execute(['cid' => $collegeId, 'email' => $email, 'hash' => $hash, 'name' => $name, 'ut' => $role]);
            $userId = (int)$ins->fetchColumn();
        }

        $pdo->prepare('INSERT INTO user_roles (user_id, role_id) SELECT :uid, id FROM roles WHERE code = :code ON CONFLICT DO NOTHING')
            ->execute(['uid' => $userId, 'code' => $role]);
    }

    echo "Seeded all 5 role accounts successfully." . PHP_EOL;
} catch (Throwable $e) {
    throw $e;
}
