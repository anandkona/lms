<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;
use App\Core\TenantContext;
use PDO;

abstract class BaseRepository
{
    protected function pdo(): PDO
    {
        return Database::connection();
    }

    protected function collegeId(): int
    {
        return TenantContext::requireCollegeId();
    }
}
