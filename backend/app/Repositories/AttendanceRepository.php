<?php
declare(strict_types=1);

namespace App\Repositories;

final class AttendanceRepository extends BaseRepository
{
    public function mark(int $sessionId, int $studentId, string $status, int $markedBy): void
    {
        $stmt = $this->pdo()->prepare(
            'INSERT INTO attendance (college_id, session_id, student_id, status, marked_by)
             VALUES (:cid, :sid, :stid, :st, :mb)
             ON CONFLICT (college_id, session_id, student_id)
             DO UPDATE SET status = EXCLUDED.status, marked_by = EXCLUDED.marked_by, marked_at = CURRENT_TIMESTAMP'
        );
        $stmt->execute([
            'cid' => $this->collegeId(),
            'sid' => $sessionId,
            'stid' => $studentId,
            'st' => $status,
            'mb' => $markedBy,
        ]);
    }

    public function listBySession(int $sessionId): array
    {
        $stmt = $this->pdo()->prepare(
            'SELECT * FROM attendance WHERE college_id = :cid AND session_id = :sid ORDER BY student_id ASC'
        );
        $stmt->execute(['cid' => $this->collegeId(), 'sid' => $sessionId]);
        return $stmt->fetchAll();
    }
}
