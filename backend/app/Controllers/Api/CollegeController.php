<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Repositories\UserRepository;
use App\Services\UserService;
use Throwable;

final class CollegeController
{
    public function listUsers(Request $request): never
    {
        $type = $request->query['user_type'] ?? null;
        Response::json(['ok' => true, 'data' => (new UserRepository())->listByType($type)]);
    }

    public function createUser(Request $request): never
    {
        $email = trim((string)$request->input('email', ''));
        $password = (string)$request->input('password', '');
        $fullName = trim((string)$request->input('full_name', ''));
        $userType = (string)$request->input('user_type', '');

        if ($email === '' || $password === '' || $fullName === '' || !in_array($userType, ['college_admin', 'hod', 'faculty', 'student'], true)) {
            Response::error('email, password, full_name, and valid user_type are required', 422);
        }

        $phone = trim((string)$request->input('phone', ''));
        if ($phone !== '' && !\App\Core\Validator::isPhone($phone)) {
            Response::error('Phone number must be a valid 10-digit mobile number', 422);
        }

        try {
            $id = (new UserService())->createUser($request->body);
            Response::json(['ok' => true, 'user_id' => $id], 201);
        } catch (Throwable $e) {
            Response::error($e->getMessage(), 409);
        }
    }
}
