<?php
declare(strict_types=1);

require_once __DIR__ . '/../api/db.php';
require_once __DIR__ . '/../api/helpers/redis.php';

$pdo = db();
$users = $pdo->query("SELECT id FROM users WHERE last_login >= DATE_SUB(NOW(), INTERVAL 1 DAY)")->fetchAll();

foreach ($users as $user) {
    $userId = (int) $user['id'];
    $stmt = $pdo->prepare(
        "SELECT
          COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE -amount END), 0) AS balance,
          COALESCE(SUM(CASE WHEN type = 'deposit' AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN amount ELSE 0 END), 0) AS month_income,
          COALESCE(SUM(CASE WHEN type = 'withdrawal' AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN amount ELSE 0 END), 0) AS month_expense
        FROM transactions
        WHERE user_id = ?"
    );
    $stmt->execute([$userId]);
    RedisCache::set("user:{$userId}:home_summary", json_encode(['ok' => true, 'summary' => $stmt->fetch()], JSON_UNESCAPED_UNICODE), 300);
}

echo 'Cache warmed: ' . count($users) . PHP_EOL;
