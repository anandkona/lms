<?php
declare(strict_types=1);

namespace App\Repositories;

final class CourseRepository extends BaseRepository
{
    public function listCourses(): array
    {
        if (\App\Services\FacultyScope::applies()) { // a trainer sees only the courses they teach
            $stmt = $this->pdo()->prepare('SELECT * FROM courses WHERE college_id = :cid AND deleted_at IS NULL AND faculty_id = :me ORDER BY id DESC');
            $stmt->execute(['cid' => $this->collegeId(), 'me' => (int)\App\Core\TenantContext::userId()]);
            return $stmt->fetchAll();
        }
        $stmt = $this->pdo()->prepare('SELECT * FROM courses WHERE college_id = :cid AND deleted_at IS NULL ORDER BY id DESC');
        $stmt->execute(['cid' => $this->collegeId()]);
        return $stmt->fetchAll();
    }

    public function createCourse(string $code, string $title, ?string $description, int $actorId): int
    {
        $stmt = $this->pdo()->prepare(
            'INSERT INTO courses (college_id, code, title, description, created_by) VALUES (:cid, :code, :title, :descr, :cb) RETURNING id'
        );
        $stmt->execute([
            'cid' => $this->collegeId(),
            'code' => $code,
            'title' => $title,
            'descr' => $description,
            'cb' => $actorId,
        ]);
        return (int)$stmt->fetchColumn();
    }
}
