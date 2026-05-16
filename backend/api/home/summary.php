<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/redis.php';

$userId = requireAuth();
$pdo = db();
$cacheKey = "user:{$userId}:home_summary";
$cached = RedisCache::get($cacheKey);
if ($cached !== false) {
    RedisCache::incr('cache:hits');
    jsonResponse(json_decode($cached, true));
}
RedisCache::incr('cache:misses');

$stmt = $pdo->prepare(
    "SELECT
      COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE -amount END), 0) AS balance,
      COALESCE(SUM(CASE WHEN type = 'deposit' AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN amount ELSE 0 END), 0) AS month_income,
      COALESCE(SUM(CASE WHEN type = 'withdrawal' AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN amount ELSE 0 END), 0) AS month_expense
    FROM transactions
    WHERE user_id = ?"
);
$stmt->execute([$userId]);
$summary = $stmt->fetch();

$stmt = $pdo->prepare(
    "SELECT category, SUM(amount) AS amount
    FROM transactions
    WHERE user_id = ? AND type = 'withdrawal' AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
    GROUP BY category
    ORDER BY amount DESC
    LIMIT 5"
);
$stmt->execute([$userId]);

$response = [
    'ok' => true,
    'summary' => [
        'balance' => (float) $summary['balance'],
        'month_income' => (float) $summary['month_income'],
        'month_expense' => (float) $summary['month_expense'],
        'top_categories' => $stmt->fetchAll(),
    ],
];
RedisCache::set($cacheKey, json_encode($response, JSON_UNESCAPED_UNICODE), 300);
jsonResponse($response);
