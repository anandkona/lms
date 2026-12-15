<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;
use App\Repositories\AcademicRepository;

final class AcademicController
{
    public function listYears(Request $request): never
    {
        Response::json(['ok' => true, 'data' => (new AcademicRepository())->listYears()]);
    }

    public function createYear(Request $request): never
    {
        $name = trim((string)$request->input('name', ''));
        $startsAt = (string)$request->input('starts_at', '');
        $endsAt = (string)$request->input('ends_at', '');
        if ($name === '' || $startsAt === '' || $endsAt === '') {
            Response::error('name, starts_at, and ends_at are required', 422);
        }
        $id = (new AcademicRepository())->createYear($name, $startsAt, $endsAt, (bool)$request->input('is_current', false), (int)TenantContext::userId());
        Response::json(['ok' => true, 'id' => $id], 201);
    }

    public function listBatches(Request $request): never
    {
        Response::json(['ok' => true, 'data' => (new AcademicRepository())->listBatches()]);
    }

    public function createBatch(Request $request): never
    {
        $ayId = (int)$request->input('academic_year_id', 0);
        $name = trim((string)$request->input('name', ''));
        if ($ayId <= 0 || $name === '') {
            Response::error('academic_year_id and name are required', 422);
        }
        $cap = $request->input('capacity') !== null ? (int)$request->input('capacity') : null;
        $id = (new AcademicRepository())->createBatch($ayId, $name, $cap, (int)TenantContext::userId());
        Response::json(['ok' => true, 'id' => $id], 201);
    }
}
