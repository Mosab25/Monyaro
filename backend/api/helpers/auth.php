<?php
declare(strict_types=1);

require_once __DIR__ . '/response.php';

function requireAuth(): int
{
    if (empty($_SESSION['user_id'])) {
        errorResponse('Unauthorized', 401);
    }
    return (int) $_SESSION['user_id'];
}

function getCurrentUserId(): ?int
{
    return isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;
}
