<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;
use App\Repositories\CourseRepository;

final class CourseController
{
    public function listCourses(Request $request): never
    {
        Response::json(['ok' => true, 'data' => (new CourseRepository())->listCourses()]);
    }

    public function createCourse(Request $request): never
    {
        $code = trim((string)$request->input('code', ''));
        $title = trim((string)$request->input('title', ''));
        if ($code === '' || $title === '') {
            Response::error('code and title are required', 422);
        }
        $id = (new CourseRepository())->createCourse(
            $code,
            $title,
            $request->input('description'),
            (int)TenantContext::userId()
        );
        Response::json(['ok' => true, 'id' => $id], 201);
    }
}
