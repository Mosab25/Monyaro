<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/csrf.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/validation.php';

requireCsrf();
$userId = requireAuth();
$data = requestJson();
$name = cleanText($data['friend_name'] ?? '', 100);
if ($name === '') {
    errorResponse('Friend name is required', 422);
}

$stmt = db()->prepare(
    'INSERT INTO frequent_friends (user_id, friend_name, outing_count)
     VALUES (?, ?, 1)
     ON DUPLICATE KEY UPDATE outing_count = outing_count + 1'
);
$stmt->execute([$userId, $name]);

jsonResponse(['ok' => true]);
