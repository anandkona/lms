<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\TenantContext;
use PDO;

/**
 * What one trainer (faculty) is responsible for, taken from the database and never from the request:
 *   courses  = courses where they are the teacher (courses.faculty_id)
 *   sessions = classes they teach (class_sessions.faculty_id)
 *   batches  = batches of those classes, plus batches given the courses they teach (batch_courses)
 *   students = students of those batches
 * The SQL fragments expect the named parameters :cid (college) and :me (the signed-in trainer).
 * Used both when data is read (bootstrap and the older list endpoints) and when a single record is asked for or changed.
 */
final class FacultyScope
{
    public const COURSES = 'SELECT id FROM courses WHERE college_id = :cid AND faculty_id = :me AND deleted_at IS NULL';
    public const SESSIONS = 'SELECT id FROM class_sessions WHERE college_id = :cid AND faculty_id = :me AND deleted_at IS NULL';
    public const BATCHES = 'SELECT batch_id FROM class_sessions WHERE college_id = :cid AND faculty_id = :me AND deleted_at IS NULL AND batch_id IS NOT NULL
        UNION SELECT batch_id FROM batch_courses WHERE college_id = :cid AND batch_id IS NOT NULL AND course_id IN (' . self::COURSES . ')';
    public const STUDENTS = "SELECT id FROM users WHERE college_id = :cid AND user_type = 'student' AND deleted_at IS NULL AND batch_id IN (" . self::BATCHES . ')';

    /** is the signed-in person a trainer (so these limits apply)? */
    public static function applies(): bool
    {
        return TenantContext::userType() === 'faculty';
    }

    private static function ids(string $sql): array
    {
        $st = Database::connection()->prepare($sql);
        $st->execute(['cid' => TenantContext::requireCollegeId(), 'me' => (int)TenantContext::userId()]);
        return array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
    }

    public static function courseIds(): array { return self::ids(self::COURSES); }
    public static function sessionIds(): array { return self::ids(self::SESSIONS); }
    public static function batchIds(): array { return self::ids(self::BATCHES); }
    public static function studentIds(): array { return self::ids(self::STUDENTS); }

    /** may this trainer take the register of this class? */
    public static function ownsSession(int $sessionId): bool
    {
        return in_array($sessionId, self::sessionIds(), true);
    }
}
