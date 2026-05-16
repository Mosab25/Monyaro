<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/response.php';

$userId = requireAuth();
$stmt = db()->prepare('SELECT id, category, monthly_limit, created_at FROM category_budgets WHERE user_id = ? ORDER BY category ASC');
$stmt->execute([$userId]);

jsonResponse(['ok' => true, 'budgets' => $stmt->fetchAll()]);
