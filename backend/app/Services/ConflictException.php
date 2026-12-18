<?php
declare(strict_types=1);

namespace App\Services;

use RuntimeException;

/** Thrown when a booking clashes; carries the clashes so the API can answer 409 with the details. */
final class ConflictException extends RuntimeException
{
    /** @param array<int,array<string,mixed>> $conflicts */
    public function __construct(public readonly array $conflicts)
    {
        parent::__construct('Scheduling conflict: ' . ($conflicts[0]['reason'] ?? 'overlapping booking'));
    }
}
