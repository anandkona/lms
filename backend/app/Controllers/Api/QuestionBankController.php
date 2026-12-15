<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class QuestionBankController
{
    public function listQuestions(Request $request): never
    {
        $stmt = Database::connection()->prepare(
            'SELECT id, category_id, question_type, difficulty, prompt, marks, created_at
             FROM questions WHERE college_id = :cid AND deleted_at IS NULL ORDER BY id DESC'
        );
        $stmt->execute(['cid' => TenantContext::requireCollegeId()]);
        Response::json(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    public function createQuestion(Request $request): never
    {
        $type = (string)$request->input('question_type', '');
        $prompt = trim((string)$request->input('prompt', ''));
        $validTypes = ['mcq', 'multi_select', 'true_false', 'fill_in', 'short', 'long', 'coding'];
        if ($prompt === '' || !in_array($type, $validTypes, true)) {
            Response::error('prompt and valid question_type are required', 422);
        }

        $stmt = Database::connection()->prepare(
            'INSERT INTO questions (college_id, category_id, question_type, difficulty, prompt, marks, created_by)
             VALUES (:cid, :cat, :qt, :diff, :prompt, :marks, :cb) RETURNING id'
        );
        $stmt->execute([
            'cid' => TenantContext::requireCollegeId(),
            'cat' => $request->input('category_id'),
            'qt' => $type,
            'diff' => $request->input('difficulty', 'medium'),
            'prompt' => $prompt,
            'marks' => (float)$request->input('marks', 1.0),
            'cb' => (int)TenantContext::userId(),
        ]);
        Response::json(['ok' => true, 'id' => (int)$stmt->fetchColumn()], 201);
    }
}
