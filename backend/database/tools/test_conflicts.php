<?php
/* Tests for App\Services\ConflictService.
   php database/tools/test_conflicts.php          pure checks only (no database connection)
   php database/tools/test_conflicts.php --live   also runs read-only SELECTs (in a rolled-back transaction) against the database in .env.
   Nothing is ever written. Use --live only on a database you own or have permission to query. */
declare(strict_types=1);
$root = dirname(__DIR__, 2);
require "$root/app/Services/ConflictException.php";
require "$root/app/Services/ConflictService.php";
use App\Services\ConflictService as C;

$pass = 0; $fail = 0;
function t(string $name, bool $ok, string $why = ''): void { global $pass, $fail; $ok ? $pass++ : $fail++; echo ($ok ? '  ok   ' : '  FAIL ') . $name . ($ok ? '' : " ($why)") . "\n"; }

echo "Time ranges\n";
t('partial overlap', C::overlaps('10:00', '11:00', '10:30', '11:30'));
t('adjacent slots do not overlap', !C::overlaps('10:00', '11:00', '11:00', '12:00'));
t('contained range overlaps', C::overlaps('09:00', '12:00', '10:00', '11:00'));
t('non-padded times compare as numbers', C::overlaps('9:00', '10:00', '09:30', '10:30'));
t('identical ranges overlap', C::overlaps('14:00', '15:00', '14:00', '15:00'));
t('earlier range does not overlap', !C::overlaps('08:00', '09:00', '09:00', '10:00'));

echo "Exam bookings\n";
$one = C::examBooking(['id' => 1, 'status' => 'scheduled', 'start_at' => '2027-01-10 10:00:00', 'end_at' => '2027-01-10 10:30:00', 'duration' => 30, 'batch_ids' => '[1, 2]']);
t('single sitting is a fixed slot', $one !== null && $one['start'] === '10:00' && $one['end'] === '10:30');
t('batch ids are read from a JSON string', $one !== null && $one['batch_ids'] === [1, 2]);
t('multi-day window is not a slot', C::examBooking(['status' => 'scheduled', 'start_at' => '2027-01-10 10:00', 'end_at' => '2027-01-14 18:00', 'duration' => 30]) === null);
t('draft exam is not booked', C::examBooking(['status' => 'draft', 'start_at' => '2027-01-10 10:00', 'end_at' => '2027-01-10 10:30', 'duration' => 30]) === null);
t('closed exam is not booked', C::examBooking(['status' => 'closed', 'start_at' => '2027-01-10 10:00', 'end_at' => '2027-01-10 10:30', 'duration' => 30]) === null);

$ex = new App\Services\ConflictException([['type' => 'faculty', 'reason' => 'x']]);
t('exception carries the conflicts', $ex->conflicts[0]['type'] === 'faculty' && str_contains($ex->getMessage(), 'Scheduling conflict'));

if (!in_array('--live', $argv, true)) {
    echo "\nLive database checks skipped (pass --live to run them).\n$pass passed, $fail failed\n";
    exit($fail ? 1 : 0);
}

foreach (file("$root/.env", FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
    $l = trim($l);
    if ($l !== '' && $l[0] !== '#' && str_contains($l, '=')) { [$k, $v] = explode('=', $l, 2); putenv(trim($k) . '=' . trim($v, " \t\"'")); }
}
require "$root/app/Core/Database.php";
echo "Live database (read only)\n";
$pdo = App\Core\Database::connection();
$pdo->beginTransaction();
try {
    C::lock($pdo, 1);
    t('advisory lock can be taken', true);
    $s = $pdo->query("SELECT id, college_id, title, date::text AS date, start, \"end\", faculty_id, batch_id FROM class_sessions
        WHERE deleted_at IS NULL AND COALESCE(status,'scheduled') <> 'cancelled' AND college_id IS NOT NULL AND faculty_id IS NOT NULL AND batch_id IS NOT NULL ORDER BY date DESC LIMIT 1")->fetch();
    if (!$s) {
        echo "  (no sessions stored, live checks skipped)\n";
    } else {
        $cid = (int)$s['college_id'];
        $same = ['date' => $s['date'], 'start' => $s['start'], 'end' => $s['end'], 'faculty_id' => $s['faculty_id'], 'batch_id' => $s['batch_id'], 'room' => '', 'mode' => 'classroom'];
        $types = array_column(C::forSession($pdo, $cid, $same, null), 'type');
        t('same trainer and batch at the same time clash', in_array('faculty', $types, true) && in_array('section', $types, true), json_encode($types));
        $own = array_filter(C::forSession($pdo, $cid, $same, (int)$s['id']), fn($c) => $c['existing_id'] === (int)$s['id']);
        t('a booking never clashes with itself when editing', $own === []);
        $next = ['start' => $s['end'], 'end' => sprintf('%02d:%02d', intdiv(C::toMin($s['end']) + 60, 60) % 24, (C::toMin($s['end']) + 60) % 60)] + $same;
        t('the next slot right after it does not clash with it', array_filter(C::forSession($pdo, $cid, $next, null), fn($c) => $c['existing_id'] === (int)$s['id']) === []);
        t('a far-future date is free', C::forSession($pdo, $cid, ['date' => '2099-01-05'] + $same, null) === []);
    }
} finally {
    $pdo->rollBack();
}
echo "\n$pass passed, $fail failed\n";
exit($fail ? 1 : 0);
