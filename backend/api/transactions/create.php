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
$payload = validateTransactionPayload(requestJson());

$stmt = db()->prepare(
    'INSERT INTO transactions (user_id, type, amount, category, note, source, metadata, date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);
$stmt->execute([
    $userId,
    $payload['type'],
    $payload['amount'],
    $payload['category'],
    $payload['note'],
    $payload['source'],
    $payload['metadata'],
    $payload['date'],
]);

RedisCache::delete("user:{$userId}:home_summary");
RedisCache::delete("user:{$userId}:balance");
RedisCache::deletePattern("user:{$userId}:transactions:*");
RedisCache::deletePattern("user:{$userId}:stats:*");

jsonResponse(['ok' => true, 'id' => (int) db()->lastInsertId()], 201);
