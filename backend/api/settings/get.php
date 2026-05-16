<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/response.php';

$userId = requireAuth();
$stmt = db()->prepare('SELECT language, daily_limit, safe_balance, currency, private_mode FROM user_settings WHERE user_id = ? LIMIT 1');
$stmt->execute([$userId]);

jsonResponse(['ok' => true, 'settings' => $stmt->fetch() ?: null]);
