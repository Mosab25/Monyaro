<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/csrf.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/validation.php';
require_once __DIR__ . '/../helpers/redis.php';

requireCsrf();
$userId = requireAuth();
$data = requestJson();
$transactionId = (int) ($data['id'] ?? 0);
if ($transactionId <= 0) {
    errorResponse('Invalid transaction id', 422);
}

$stmt = db()->prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?');
$stmt->execute([$transactionId, $userId]);

RedisCache::delete("user:{$userId}:home_summary");
RedisCache::delete("user:{$userId}:balance");
RedisCache::deletePattern("user:{$userId}:transactions:*");
RedisCache::deletePattern("user:{$userId}:stats:*");

jsonResponse(['ok' => true, 'deleted' => $stmt->rowCount()]);
