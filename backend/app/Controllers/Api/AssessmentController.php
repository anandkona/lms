<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;
use App\Repositories\AssessmentRepository;
use App\Services\AssessmentService;

final class AssessmentController
{
    public function listAssessments(Request $request): never
    {
        Response::json(['ok' => true, 'data' => (new AssessmentRepository())->listAssessments()]);
    }

    public function createAssessment(Request $request): never
    {
        $title = trim((string)$request->input('title', ''));
        if ($title === '') {
            Response::error('title is required', 422);
        }
        $id = (new AssessmentRepository())->createAssessment($request->body, (int)TenantContext::userId());
        Response::json(['ok' => true, 'id' => $id], 201);
    }

    public function releaseResults(Request $request, array $params): never
    {
        $assessmentId = (int)($params['id'] ?? 0);
        if ($assessmentId <= 0) {
            Response::error('Valid assessment id required', 422);
        }
        (new AssessmentService())->releaseResults($assessmentId);
        Response::json(['ok' => true]);
    }

    public function myResults(Request $request): never
    {
        $studentId = (int)TenantContext::userId();
        Response::json(['ok' => true, 'data' => (new AssessmentRepository())->getStudentResults($studentId)]);
    }
}
