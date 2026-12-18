<?php
declare(strict_types=1);
/* Pure checks of the shared validator (no database). Run: php database/tools/test_rules.php */
require dirname(__DIR__, 2) . '/app/Core/Validator.php';
use App\Core\Validator;
$p = $f = 0;
$t = function (string $name, bool $ok) use (&$p, &$f) { echo ($ok ? '  ok   ' : '  FAIL ') . $name . "\n"; $ok ? $p++ : $f++; };
foreach ([['9876543210', true], ['+91 98765 43210', true], ['098765-43210', true], ['987654321', false], ['12345678', false], ['5876543210', false], ['98765432101', false], ['98765abcde', false], ['', false]] as [$v, $ok]) {
    $t("phone '$v' " . ($ok ? 'accepted' : 'rejected'), Validator::isPhone($v) === $ok);
}
foreach ([['2026-12-15', true], ['2027-02-30', false], ['2026-13-01', false], ['15-12-2026', false], ['', false]] as [$v, $ok]) {
    $t("date '$v' " . ($ok ? 'valid' : 'invalid'), Validator::isDate($v) === $ok);
}
foreach ([['phone', true], ['alt_phone', true], ['guardian_phone', true], ['mobile', true], ['telephone_note', false], ['email', false]] as [$v, $ok]) {
    $t("column '$v' " . ($ok ? 'is a phone column' : 'is not'), Validator::isPhoneColumn($v) === $ok);
}
foreach ([['users', 'govt_id', '2345 6789 0123', true], ['users', 'govt_id', 'ABCDE1234F', true], ['users', 'govt_id', '12345', false], ['users', 'govt_id', '123456789012', false],
    ['users', 'pincode', '530001', true], ['users', 'pincode', '53001', false], ['users', 'email', 'a@b.co', true], ['users', 'email', 'a@b', false],
    ['users', 'full_name', 'Dr. K. Rao', true], ['users', 'full_name', 'Ravi123', false], ['users', 'city', 'Visakhapatnam', true], ['users', 'city', '12345', false],
    ['users', 'cgpa', '10', true], ['users', 'cgpa', '10.5', false], ['users', 'backlogs', '1.5', false], ['users', 'roll_number', '22AG1A0501', true], ['users', 'roll_number', 'a b', false],
    ['users', 'dob', '2004-05-10', true], ['users', 'dob', '2024-01-01', false], ['users', 'linkedin', 'linkedin.com/x', false],
    ['batches', 'capacity', '300', true], ['batches', 'capacity', '301', false], ['assessments', 'duration', '0', false], ['questions', 'marks', '51', false]] as [$tb, $col, $v, $ok]) {
    $t("$tb.$col '$v' " . ($ok ? 'accepted' : 'rejected'), (Validator::fieldProblem($tb, $col, $v) === '') === $ok);
}
echo "\n$p passed, $f failed\n";
exit($f ? 1 : 0);
