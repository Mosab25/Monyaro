<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/csrf.php';
require_once __DIR__ . '/../helpers/redis.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/validation.php';

requireCsrf();
$userId = requireAuth();
$data = requestJson();
$category = cleanText($data['category'] ?? '', 50);
$limit = (float) ($data['monthly_limit'] ?? 0);
if ($category === '' || $limit <= 0) {
    errorResponse('Invalid category budget', 422);
}

$stmt = db()->prepare(
    'INSERT INTO category_budgets (user_id, category, monthly_limit)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE monthly_limit = VALUES(monthly_limit)'
);
$stmt->execute([$userId, $category, $limit]);
RedisCache::delete("user:{$userId}:home_summary");

jsonResponse(['ok' => true], 201);
