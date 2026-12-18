<?php
declare(strict_types=1);

namespace App\Repositories;

final class AcademicRepository extends BaseRepository
{
    public function listYears(): array
    {
        $stmt = $this->pdo()->prepare('SELECT * FROM academic_years WHERE college_id = :cid AND deleted_at IS NULL ORDER BY id DESC');
        $stmt->execute(['cid' => $this->collegeId()]);
        return $stmt->fetchAll();
    }

    public function createYear(string $name, string $startsAt, string $endsAt, bool $isCurrent, int $actorId): int
    {
        $stmt = $this->pdo()->prepare(
            'INSERT INTO academic_years (college_id, name, starts_at, ends_at, is_current, created_by)
             VALUES (:cid, :name, :sa, :ea, :cur, :cb) RETURNING id'
        );
        $stmt->execute([
            'cid' => $this->collegeId(),
            'name' => $name,
            'sa' => $startsAt,
            'ea' => $endsAt,
            'cur' => $isCurrent ? 1 : 0,
            'cb' => $actorId,
        ]);
        return (int)$stmt->fetchColumn();
    }

    public function listBatches(): array
    {
        if (\App\Services\FacultyScope::applies()) { // a trainer sees only the batches they teach
            $stmt = $this->pdo()->prepare('SELECT * FROM batches WHERE college_id = :cid AND deleted_at IS NULL AND id IN (' . \App\Services\FacultyScope::BATCHES . ') ORDER BY id DESC');
            $stmt->execute(['cid' => $this->collegeId(), 'me' => (int)\App\Core\TenantContext::userId()]);
            return $stmt->fetchAll();
        }
        $stmt = $this->pdo()->prepare('SELECT * FROM batches WHERE college_id = :cid AND deleted_at IS NULL ORDER BY id DESC');
        $stmt->execute(['cid' => $this->collegeId()]);
        return $stmt->fetchAll();
    }

    public function createBatch(int $academicYearId, string $name, ?int $capacity, int $actorId): int
    {
        $stmt = $this->pdo()->prepare(
            'INSERT INTO batches (college_id, academic_year_id, name, capacity, created_by)
             VALUES (:cid, :ayid, :name, :cap, :cb) RETURNING id'
        );
        $stmt->execute([
            'cid' => $this->collegeId(),
            'ayid' => $academicYearId,
            'name' => $name,
            'cap' => $capacity,
            'cb' => $actorId,
        ]);
        return (int)$stmt->fetchColumn();
    }
}
