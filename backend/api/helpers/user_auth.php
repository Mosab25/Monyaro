<?php
declare(strict_types=1);

require_once __DIR__ . '/response.php';

function normalizeEmail(string $email): string
{
    return mb_strtolower(trim($email));
}

function validateAuthName(string $name): string
{
    $clean = mb_substr(trim(strip_tags($name)), 0, 150);
    if (mb_strlen($clean) < 2) {
        errorResponse('Name must be at least 2 characters', 422);
    }
    return $clean;
}

function validateAuthEmail(string $email): string
{
    $clean = normalizeEmail($email);
    if (!filter_var($clean, FILTER_VALIDATE_EMAIL)) {
        errorResponse('Invalid email address', 422);
    }
    return $clean;
}

function validateAuthPassword(string $password): string
{
    $clean = trim($password);
    if (strlen($clean) < 8) {
        errorResponse('Password must be at least 8 characters', 422);
    }
    return $clean;
}

function ensureUsersPasswordHashColumn(PDO $pdo): void
{
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'users'
           AND COLUMN_NAME = 'password_hash'"
    );
    $stmt->execute();
    $hasColumn = (int) $stmt->fetchColumn() > 0;
    if ($hasColumn) {
        return;
    }

    $pdo->exec("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NULL AFTER email");
}

function startUserSession(int $userId, string $name, string $email): void
{
    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;
    $_SESSION['name'] = $name;
    $_SESSION['email'] = $email;
}
