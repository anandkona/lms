<?php
declare(strict_types=1);

namespace App\Services;

use PDO;
use RuntimeException;

/**
 * Authoritative scheduling conflict checks, shared by every write that books time
 * (class and CRT sessions, fixed-time examinations). The React app runs the same rules first so it can explain
 * and offer alternatives; this class decides, because a browser can be bypassed.
 *
 * Rules (real data only):
 *   faculty     one trainer cannot take two overlapping sessions
 *   section     one batch cannot attend two overlapping sessions
 *   room        one physical room cannot host two overlapping sessions (online links are not rooms)
 *   student     a student cannot sit two overlapping fixed-time exams
 *   exam_class  a fixed-time exam cannot overlap a session of a batch whose students sit it
 * A fixed-time exam is one whose window is a single sitting (same day, no longer than duration + 30 minutes).
 * Times are compared as real ranges: 10:00-11:00 and 11:00-12:00 do not overlap.
 */
final class ConflictService
{
    public static function toMin(?string $t): int
    {
        [$h, $m] = array_map('intval', explode(':', substr((string)$t, 0, 5)) + [0, 0]);
        return $h * 60 + $m;
    }

    public static function overlaps(string $aStart, string $aEnd, string $bStart, string $bEnd): bool
    {
        return self::toMin($aStart) < self::toMin($bEnd) && self::toMin($bStart) < self::toMin($aEnd);
    }

    /** @return array{date:string,time:string} */
    private static function stamp(?string $v): array
    {
        $v = str_replace('T', ' ', (string)$v);
        return ['date' => substr($v, 0, 10), 'time' => substr($v, 11, 5) ?: '00:00'];
    }

    /** "Lab 1", "lab-1" and "LAB  1" are the same room */
    public static function roomKey($r): string
    {
        return preg_replace('/[^a-z0-9]/', '', strtolower((string)$r));
    }

    private static function isRoom(array $s): bool
    {
        $room = trim((string)($s['room'] ?? ''));
        return ($s['mode'] ?? '') !== 'online' && $room !== '' && !preg_match('#^https?:#i', $room);
    }

    private static function ids(mixed $v): array
    {
        if (is_string($v)) {
            $v = json_decode($v, true);
        }
        return is_array($v) ? array_values(array_map('intval', $v)) : [];
    }

    /** a stored or incoming assessment as a booking (null when it has no fixed slot) */
    public static function examBooking(array $a): ?array
    {
        if (in_array($a['status'] ?? 'draft', ['draft', 'closed'], true)) {
            return null;
        }
        $from = self::stamp($a['start_at'] ?? null);
        $to = self::stamp($a['end_at'] ?? null);
        if ($from['date'] === '' || $from['date'] !== $to['date']) {
            return null;
        }
        if (self::toMin($to['time']) - self::toMin($from['time']) > (int)($a['duration'] ?? 0) + 30) {
            return null; // an open window, not a booked slot
        }
        $extra = is_string($a['extra'] ?? null) ? (json_decode($a['extra'], true) ?: []) : ($a['extra'] ?? []);
        return ['kind' => 'exam', 'id' => (int)($a['id'] ?? 0), 'title' => (string)($a['title'] ?? 'Examination'), 'date' => $from['date'], 'start' => $from['time'], 'end' => $to['time'],
            'batch_ids' => self::ids($a['batch_ids'] ?? []), 'student_ids' => self::ids($a['student_ids'] ?? $extra['student_ids'] ?? []),
            'departments' => (array)($a['department_codes'] ?? $extra['department_codes'] ?? [])];
    }

    /** students sitting an exam: its batches, named students and departments */
    private static function examStudents(PDO $pdo, int $college, array $e): array
    {
        $out = $e['student_ids'];
        $st = $pdo->prepare("SELECT id, batch_id, department FROM users WHERE college_id = :c AND user_type = 'student' AND deleted_at IS NULL AND COALESCE(status,'active') <> 'inactive'");
        $st->execute(['c' => $college]);
        foreach ($st->fetchAll() as $u) {
            if (in_array((int)$u['batch_id'], $e['batch_ids'], true) || in_array($u['department'], $e['departments'], true)) {
                $out[] = (int)$u['id'];
            }
        }
        return array_values(array_unique($out));
    }

    private static function batchStudents(PDO $pdo, int $college, int $batch): array
    {
        $st = $pdo->prepare("SELECT id FROM users WHERE college_id = :c AND user_type = 'student' AND deleted_at IS NULL AND batch_id = :b");
        $st->execute(['c' => $college, 'b' => $batch]);
        return array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
    }

    /** serialises concurrent bookings of one college: held until the surrounding transaction ends */
    public static function lock(PDO $pdo, int $college): void
    {
        $st = $pdo->prepare('SELECT pg_advisory_xact_lock(hashtext(:k))');
        $st->execute(['k' => "schedule:$college"]);
    }

    /**
     * @param array $s incoming session (app shape: date, start, end, faculty_id, batch_id, room, mode)
     * @param array $pending sessions queued earlier in the same request but not written yet
     * @return array<int,array<string,mixed>>
     */
    public static function forSession(PDO $pdo, int $college, array $s, ?int $excludeId, array $pending = []): array
    {
        $out = [];
        if (empty($s['date']) || empty($s['start']) || empty($s['end'])) {
            return $out;
        }
        $st = $pdo->prepare("SELECT id, title, date::text AS date, start, \"end\", faculty_id, batch_id, room, mode FROM class_sessions
            WHERE college_id = :c AND date = :d AND deleted_at IS NULL AND COALESCE(status,'scheduled') <> 'cancelled'");
        $st->execute(['c' => $college, 'd' => $s['date']]);
        $others = array_merge($st->fetchAll(), $pending);
        foreach ($others as $o) {
            if ($excludeId !== null && (int)$o['id'] === $excludeId) {
                continue;
            }
            if (!self::overlaps($s['start'], $s['end'], (string)$o['start'], (string)$o['end'])) {
                continue;
            }
            $what = fn(string $resource) => "{$resource} already has \"{$o['title']}\" ({$o['start']}-{$o['end']}) on {$s['date']}, which overlaps {$s['start']}-{$s['end']}.";
            if (!empty($s['faculty_id']) && (int)$o['faculty_id'] === (int)$s['faculty_id']) {
                $out[] = ['type' => 'faculty', 'existing_id' => (int)$o['id'], 'existing_kind' => 'session', 'reason' => $what('This trainer')];
            }
            if (!empty($s['batch_id']) && (int)$o['batch_id'] === (int)$s['batch_id']) {
                $out[] = ['type' => 'section', 'existing_id' => (int)$o['id'], 'existing_kind' => 'session', 'reason' => $what('This batch')];
            }
            if (self::isRoom($s) && self::isRoom($o) && self::roomKey($s['room']) === self::roomKey($o['room'])) {
                $out[] = ['type' => 'room', 'existing_id' => (int)$o['id'], 'existing_kind' => 'session', 'reason' => $what("Room {$s['room']}")];
            }
        }
        if (!empty($s['batch_id'])) {
            $students = null;
            foreach (self::fixedExams($pdo, $college, $s['date'], null) as $e) {
                if (!self::overlaps($s['start'], $s['end'], $e['start'], $e['end'])) {
                    continue;
                }
                $students ??= self::batchStudents($pdo, $college, (int)$s['batch_id']);
                if (array_intersect($students, self::examStudents($pdo, $college, $e))) {
                    $out[] = ['type' => 'exam_class', 'existing_id' => $e['id'], 'existing_kind' => 'exam', 'reason' => "Students of this batch sit the exam \"{$e['title']}\" ({$e['start']}-{$e['end']}) on {$s['date']}, which overlaps this session."];
                }
            }
        }
        return $out;
    }

    /** @return array<int,array<string,mixed>> fixed-time exams on a day */
    private static function fixedExams(PDO $pdo, int $college, string $date, ?int $excludeId): array
    {
        $st = $pdo->prepare("SELECT * FROM assessments WHERE college_id = :c AND deleted_at IS NULL AND start_at::date = :d AND COALESCE(status,'draft') NOT IN ('draft','closed')");
        $st->execute(['c' => $college, 'd' => $date]);
        $out = [];
        foreach ($st->fetchAll() as $a) {
            if ($excludeId !== null && (int)$a['id'] === $excludeId) {
                continue;
            }
            if ($b = self::examBooking($a)) {
                $out[] = $b;
            }
        }
        return $out;
    }

    /** @param array $e incoming assessment (app shape) */
    public static function forExam(PDO $pdo, int $college, array $e, ?int $excludeId): array
    {
        $out = [];
        $b = self::examBooking($e);
        if (!$b) {
            return $out;
        }
        $mine = self::examStudents($pdo, $college, $b);
        foreach (self::fixedExams($pdo, $college, $b['date'], $excludeId) as $o) {
            if (self::overlaps($b['start'], $b['end'], $o['start'], $o['end']) && ($common = array_intersect($mine, self::examStudents($pdo, $college, $o)))) {
                $out[] = ['type' => 'student', 'existing_id' => $o['id'], 'existing_kind' => 'exam', 'reason' => count($common) . " student(s) also sit \"{$o['title']}\" ({$o['start']}-{$o['end']}) on {$b['date']}, which overlaps {$b['start']}-{$b['end']}."];
            }
        }
        $st = $pdo->prepare("SELECT id, title, start, \"end\", batch_id FROM class_sessions WHERE college_id = :c AND date = :d AND deleted_at IS NULL AND COALESCE(status,'scheduled') <> 'cancelled'");
        $st->execute(['c' => $college, 'd' => $b['date']]);
        foreach ($st->fetchAll() as $s) {
            if ($s['batch_id'] && self::overlaps($b['start'], $b['end'], (string)$s['start'], (string)$s['end'])
                && array_intersect($mine, self::batchStudents($pdo, $college, (int)$s['batch_id']))) {
                $out[] = ['type' => 'exam_class', 'existing_id' => (int)$s['id'], 'existing_kind' => 'session', 'reason' => "Students of this exam have the class \"{$s['title']}\" ({$s['start']}-{$s['end']}) on {$b['date']}, which overlaps this exam."];
            }
        }
        return $out;
    }
}
