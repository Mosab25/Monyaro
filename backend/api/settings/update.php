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
$language = ($data['language'] ?? 'en') === 'ar' ? 'ar' : 'en';
$dailyLimit = max(0, (float) ($data['daily_limit'] ?? 0));
$safeBalance = max(0, (float) ($data['safe_balance'] ?? 0));
$currency = strtoupper(cleanText($data['currency'] ?? 'EGP', 3)) ?: 'EGP';
$privateMode = !empty($data['private_mode']) ? 1 : 0;

$stmt = db()->prepare(
    'INSERT INTO user_settings (user_id, language, daily_limit, safe_balance, currency, private_mode)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE language = VALUES(language), daily_limit = VALUES(daily_limit),
       safe_balance = VALUES(safe_balance), currency = VALUES(currency), private_mode = VALUES(private_mode)'
);
$stmt->execute([$userId, $language, $dailyLimit, $safeBalance, $currency, $privateMode]);

RedisCache::delete("user:{$userId}:settings");
RedisCache::delete("user:{$userId}:home_summary");

jsonResponse(['ok' => true]);
