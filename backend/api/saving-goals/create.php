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
$title = cleanText($data['title'] ?? '', 120);
$target = (float) ($data['target_amount'] ?? 0);
$current = max(0, (float) ($data['current_amount'] ?? 0));
$deadline = cleanText($data['deadline'] ?? '', 10) ?: null;

if ($title === '' || $target <= 0) {
    errorResponse('Invalid saving goal', 422);
}
if ($deadline !== null && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $deadline)) {
    errorResponse('Invalid deadline', 422);
}

$stmt = db()->prepare('INSERT INTO saving_goals (user_id, title, target_amount, current_amount, deadline) VALUES (?, ?, ?, ?, ?)');
$stmt->execute([$userId, $title, $target, $current, $deadline]);

jsonResponse(['ok' => true, 'id' => (int) db()->lastInsertId()], 201);
