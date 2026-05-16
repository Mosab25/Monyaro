<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/csrf.php';
require_once __DIR__ . '/../helpers/rate_limit.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/user_auth.php';
require_once __DIR__ . '/../helpers/validation.php';

$data = requestJson();
$name = validateAuthName((string) ($data['name'] ?? ''));
$emailRaw = (string) ($data['email'] ?? '');
enforceAuthRateLimit('register', $emailRaw);
$email = validateAuthEmail($emailRaw);
$password = validateAuthPassword((string) ($data['password'] ?? ''));

$pdo = db();
ensureUsersPasswordHashColumn($pdo);

$existingStmt = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = ? LIMIT 1');
$existingStmt->execute([$email]);
$existing = $existingStmt->fetch();
if ($existing) {
    if (!empty($existing['password_hash'])) {
        errorResponse('Email already in use', 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $updateStmt = $pdo->prepare(
        'UPDATE users
         SET name = ?, password_hash = ?, last_login = NOW()
         WHERE id = ?'
    );
    $updateStmt->execute([$name, $hash, (int) $existing['id']]);

    $userId = (int) $existing['id'];
    startUserSession($userId, $name, $email);
    jsonResponse([
        'ok' => true,
        'user' => ['id' => $userId, 'name' => $name, 'email' => $email, 'avatar' => null],
        'csrf_token' => csrfToken(),
    ]);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$insertStmt = $pdo->prepare(
    'INSERT INTO users (google_id, name, email, password_hash, avatar, created_at, last_login)
     VALUES (NULL, ?, ?, ?, NULL, NOW(), NOW())'
);
$insertStmt->execute([$name, $email, $hash]);
$userId = (int) $pdo->lastInsertId();

startUserSession($userId, $name, $email);
jsonResponse([
    'ok' => true,
    'user' => ['id' => $userId, 'name' => $name, 'email' => $email, 'avatar' => null],
    'csrf_token' => csrfToken(),
]);
