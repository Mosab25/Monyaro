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
$id = (int) ($data['id'] ?? 0);
$current = max(0, (float) ($data['current_amount'] ?? 0));
if ($id <= 0) {
    errorResponse('Invalid goal id', 422);
}

$stmt = db()->prepare('UPDATE saving_goals SET current_amount = ? WHERE id = ? AND user_id = ?');
$stmt->execute([$current, $id, $userId]);

jsonResponse(['ok' => true, 'updated' => $stmt->rowCount()]);
