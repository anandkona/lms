<?php
declare(strict_types=1);

$base = dirname(__DIR__) . '/storage';

return [
    'base' => $base,
    'materials' => $base . '/materials',
    'submissions' => $base . '/submissions',
    'certificates' => $base . '/certificates',
    'logs' => $base . '/logs',
];
