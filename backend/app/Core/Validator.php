<?php
declare(strict_types=1);

namespace App\Core;

/** Shared input rules, used by every write path so the server never trusts the browser's checks. */
final class Validator
{
    /** an Indian mobile number: exactly 10 digits starting 6-9, with an optional +91 or leading 0 (spaces and dashes ignored) */
    public static function isPhone(mixed $v): bool
    {
        $s = preg_replace('/[\s-]/', '', (string)$v) ?? '';
        return (bool)preg_match('/^(?:\+91|0)?[6-9]\d{9}$/', $s);
    }

    /** a real calendar date written YYYY-MM-DD */
    public static function isDate(mixed $v): bool
    {
        if (!is_string($v) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m)) {
            return false;
        }
        return checkdate((int)$m[2], (int)$m[3], (int)$m[1]);
    }

    /** column names that hold a phone number */
    public static function isPhoneColumn(string $col): bool
    {
        return (bool)preg_match('/(^|_)(phone|mobile)$/', $col);
    }

    /* ---------------- Field rules by column name. The browser has the same list (ui/validation.js: fieldProblem). ---------------- */

    /** tables the rules apply to, and the columns that may not be blank there */
    public const REQUIRED = ['users' => ['full_name', 'email'], 'colleges' => ['name', 'email'], 'plans' => ['name'], 'years' => ['name'], 'programmes' => ['name'],
        'departments' => ['code', 'name'], 'branches' => ['name'], 'semesters' => ['name'], 'sections' => ['name'], 'batches' => ['name'], 'courses' => ['title', 'code'],
        'crt_tracks' => ['name'], 'questions' => ['prompt'], 'assessments' => ['title'], 'assignments' => ['title'], 'training_groups' => ['name'], 'message_templates' => ['name', 'body']];

    /** values that may appear only once (inside one college) */
    public const UNIQUE = ['users' => ['roll_number', 'employee_id'], 'plans' => ['name'], 'years' => ['name'], 'programmes' => ['name'], 'departments' => ['code', 'name'],
        'batches' => ['name'], 'courses' => ['code']];

    /** '' when the value is fine (or empty), otherwise the message to show */
    public static function fieldProblem(string $table, string $col, mixed $value, array $row = []): string
    {
        if (!(is_string($value) || is_int($value) || is_float($value))) {
            return '';
        }
        $v = trim((string)$value);
        if ($v === '') {
            return '';
        }
        $name = ['govt_id' => 'Aadhaar / Govt. ID', 'dob' => 'Date of birth', 'cgpa' => 'CGPA', 'pincode' => 'PIN code', 'tenth_percent' => '10th %', 'twelfth_percent' => '12th %'][$col]
            ?? ucfirst(str_replace('_', ' ', $col));
        $y = (int)date('Y');
        $numbers = ['cgpa' => [0, 10], 'backlogs' => [0, 40, true], 'tenth_percent' => [0, 100], 'twelfth_percent' => [0, 100], 'diploma_percent' => [0, 100],
            'admission_year' => [2000, $y + 1, true], 'year_of_passing' => [1950, $y + 6, true], 'experience_years' => [0, 50], 'industry_experience_years' => [0, 50],
            'workload' => [0, 40], 'publications' => [0, 1000, true], 'capacity' => [1, 300, true], 'duration_years' => [1, 6, true], 'duration_hours' => [1, 500], 'duration_weeks' => [1, 52, true],
            'completion' => [1, 100], 'attempts_allowed' => [1, 5, true], 'pass_percentage' => [0, 100], 'max_marks' => [1, 100], 'price_year' => [0, 10000000], 'grace_days' => [0, 90, true]];
        $byTable = ['assessments' => ['duration' => [1, 300, true]], 'questions' => ['marks' => [0.5, 50], 'negative_marks' => [0, 10]],
            'plans' => ['max_students' => [1, 100000, true], 'max_faculty' => [1, 100000, true], 'max_admins' => [1, 100000, true]]];
        if ($rule = $byTable[$table][$col] ?? $numbers[$col] ?? null) {
            if (!is_numeric($v) || (float)$v < $rule[0] || (float)$v > $rule[1]) {
                return "$name must be between {$rule[0]} and {$rule[1]}";
            }
            return !empty($rule[2]) && floor((float)$v) !== (float)$v ? "$name must be a whole number" : '';
        }
        if ($col === 'govt_id') {
            $id = strtoupper(preg_replace('/[\s-]/', '', $v) ?? '');
            return preg_match('/^([2-9]\d{11}|[A-Z]{5}\d{4}[A-Z])$/', $id) ? '' : 'Enter a 12-digit Aadhaar number (not starting with 0 or 1) or a PAN like ABCDE1234F';
        }
        if ($col === 'pincode') {
            return preg_match('/^[1-9]\d{5}$/', $v) ? '' : 'PIN code must be 6 digits and cannot start with 0';
        }
        if ($col === 'email' || str_ends_with($col, '_email')) {
            return strlen($v) <= 120 && preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/', $v) ? '' : "$name is not a valid email address";
        }
        if (in_array($col, ['full_name', 'father_name', 'mother_name', 'guardian_name', 'emergency_name'], true)) {
            return preg_match("/^[A-Za-z][A-Za-z .'-]{1,79}$/", $v) ? '' : "$name must be 2–80 letters (spaces, dots and hyphens allowed)";
        }
        if (in_array($col, ['city', 'state', 'nationality', 'guardian_relation', 'emergency_relation'], true)) {
            return preg_match("/^\p{L}[\p{L} .'()\/&-]{1,59}$/u", $v) ? '' : "$name must be 2–60 letters, without numbers";
        }
        if (in_array($col, ['roll_number', 'employee_id', 'admission_number'], true)) {
            return preg_match('/^[A-Za-z0-9][A-Za-z0-9\/-]{1,29}$/', $v) ? '' : "$name must be 2–30 letters, digits, / or -";
        }
        if (in_array($col, ['linkedin', 'github', 'portfolio', 'website', 'google_scholar', 'logo_url'], true)) {
            return strlen($v) <= 300 && preg_match('/^https?:\/\/[^\s\/$.?#].[^\s]*$/i', $v) ? '' : "$name must be a link starting with http:// or https://";
        }
        if ($col === 'dob') {
            if (!self::isDate($v)) {
                return 'Date of birth is not a valid date';
            }
            $age = (time() - strtotime($v)) / 31557600;
            $min = ($row['user_type'] ?? 'student') === 'student' ? 15 : 18;
            return $age >= $min && $age <= 100 ? '' : "Age must be between $min and 100 years";
        }
        if ($col === 'date_of_joining') {
            return self::isDate($v) && $v >= '1970-01-01' && strtotime($v) <= time() + 180 * 86400 ? '' : 'Date of joining must be a date after 1970 and at most 6 months ahead';
        }
        if (in_array($col, ['name', 'title', 'code', 'topic', 'subject'], true) && mb_strlen($v) > 200) {
            return "$name must be at most 200 characters";
        }
        return '';
    }
}
