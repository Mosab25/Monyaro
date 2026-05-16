<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/response.php';

$userId = requireAuth();
$stmt = db()->prepare('SELECT id, title, target_amount, current_amount, deadline, created_at FROM saving_goals WHERE user_id = ? ORDER BY created_at DESC');
$stmt->execute([$userId]);

jsonResponse(['ok' => true, 'goals' => $stmt->fetchAll()]);
