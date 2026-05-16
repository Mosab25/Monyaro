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
$emailRaw = (string) ($data['email'] ?? '');
enforceAuthRateLimit('login', $emailRaw);
$email = validateAuthEmail($emailRaw);
$password = validateAuthPassword((string) ($data['password'] ?? ''));

$pdo = db();
ensureUsersPasswordHashColumn($pdo);

$stmt = $pdo->prepare('SELECT id, name, email, avatar, password_hash FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || empty($user['password_hash']) || !password_verify($password, (string) $user['password_hash'])) {
    errorResponse('Invalid email or password', 401);
}

if (password_needs_rehash((string) $user['password_hash'], PASSWORD_DEFAULT)) {
    $rehash = password_hash($password, PASSWORD_DEFAULT);
    $updatePasswordStmt = $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
    $updatePasswordStmt->execute([$rehash, (int) $user['id']]);
}

$updateLoginStmt = $pdo->prepare('UPDATE users SET last_login = NOW() WHERE id = ?');
$updateLoginStmt->execute([(int) $user['id']]);

startUserSession((int) $user['id'], (string) $user['name'], (string) $user['email']);
jsonResponse([
    'ok' => true,
    'user' => [
        'id' => (int) $user['id'],
        'name' => (string) $user['name'],
        'email' => (string) $user['email'],
        'avatar' => $user['avatar'] ?? null,
    ],
    'csrf_token' => csrfToken(),
]);
