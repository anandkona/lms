<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class CrtController
{
    public function listTracks(Request $request): never
    {
        $stmt = Database::connection()->prepare('SELECT * FROM crt_tracks WHERE college_id = :cid ORDER BY id DESC');
        $stmt->execute(['cid' => TenantContext::requireCollegeId()]);
        Response::json(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    public function createTrack(Request $request): never
    {
        $name = trim((string)$request->input('name', ''));
        $category = (string)$request->input('category', '');
        $valid = ['aptitude', 'reasoning', 'verbal', 'programming', 'core_cs', 'soft_skills', 'interview_prep'];
        if ($name === '' || !in_array($category, $valid, true)) {
            Response::error('name and valid category are required', 422);
        }
        $stmt = Database::connection()->prepare(
            'INSERT INTO crt_tracks (college_id, name, category) VALUES (:cid, :name, :cat) RETURNING id'
        );
        $stmt->execute(['cid' => TenantContext::requireCollegeId(), 'name' => $name, 'cat' => $category]);
        Response::json(['ok' => true, 'id' => (int)$stmt->fetchColumn()], 201);
    }
}
