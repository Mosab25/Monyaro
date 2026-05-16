<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/redis.php';
require_once __DIR__ . '/../helpers/response.php';

requireAuth();
$hits = (int) (RedisCache::get('cache:hits') ?: 0);
$misses = (int) (RedisCache::get('cache:misses') ?: 0);
$total = $hits + $misses;

jsonResponse([
    'ok' => true,
    'hits' => $hits,
    'misses' => $misses,
    'hit_rate' => $total > 0 ? round(($hits / $total) * 100, 2) : 0,
]);
