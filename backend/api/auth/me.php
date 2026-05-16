<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/csrf.php';
require_once __DIR__ . '/../helpers/response.php';

$userId = getCurrentUserId();
if (!$userId) {
    jsonResponse(['ok' => true, 'user' => null, 'csrf_token' => csrfToken()]);
}

$stmt = db()->prepare('SELECT id, name, email, avatar FROM users WHERE id = ? LIMIT 1');
$stmt->execute([$userId]);
jsonResponse(['ok' => true, 'user' => $stmt->fetch() ?: null, 'csrf_token' => csrfToken()]);
