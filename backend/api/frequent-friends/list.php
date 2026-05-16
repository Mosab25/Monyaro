<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/response.php';

$userId = requireAuth();
$stmt = db()->prepare('SELECT id, friend_name, outing_count FROM frequent_friends WHERE user_id = ? ORDER BY outing_count DESC, friend_name ASC LIMIT 10');
$stmt->execute([$userId]);

jsonResponse(['ok' => true, 'friends' => $stmt->fetchAll()]);
