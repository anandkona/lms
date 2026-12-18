<?php
declare(strict_types=1);

namespace App\Repositories;

final class AssessmentRepository extends BaseRepository
{
    public function listAssessments(): array
    {
        if (\App\Services\FacultyScope::applies()) { // a trainer sees only exams they created or that belong to their courses
            $stmt = $this->pdo()->prepare('SELECT * FROM assessments WHERE college_id = :cid AND deleted_at IS NULL AND (created_by = :me OR course_id IN (' . \App\Services\FacultyScope::COURSES . ')) ORDER BY id DESC');
            $stmt->execute(['cid' => $this->collegeId(), 'me' => (int)\App\Core\TenantContext::userId()]);
            return $stmt->fetchAll();
        }
        $stmt = $this->pdo()->prepare('SELECT * FROM assessments WHERE college_id = :cid AND deleted_at IS NULL ORDER BY id DESC');
        $stmt->execute(['cid' => $this->collegeId()]);
        return $stmt->fetchAll();
    }

    public function createAssessment(array $data, int $actorId): int
    {
        $stmt = $this->pdo()->prepare(
            'INSERT INTO assessments (college_id, course_id, title, duration_minutes, max_attempts, randomize_questions, starts_at, ends_at, created_by)
             VALUES (:cid, :course_id, :title, :dur, :att, :rand, :sa, :ea, :cb) RETURNING id'
        );
        $stmt->execute([
            'cid' => $this->collegeId(),
            'course_id' => $data['course_id'] ?? null,
            'title' => $data['title'],
            'dur' => (int)($data['duration_minutes'] ?? 60),
            'att' => (int)($data['max_attempts'] ?? 1),
            'rand' => !empty($data['randomize_questions']) ? 1 : 0,
            'sa' => $data['starts_at'] ?? null,
            'ea' => $data['ends_at'] ?? null,
            'cb' => $actorId,
        ]);
        return (int)$stmt->fetchColumn();
    }

    public function getStudentResults(int $studentId): array
    {
        $stmt = $this->pdo()->prepare(
            'SELECT r.*, a.title AS assessment_title
             FROM results r
             JOIN assessments a ON a.id = r.assessment_id
             WHERE r.college_id = :cid AND r.student_id = :sid AND r.is_released = TRUE
             ORDER BY r.id DESC'
        );
        $stmt->execute(['cid' => $this->collegeId(), 'sid' => $studentId]);
        return $stmt->fetchAll();
    }
}
