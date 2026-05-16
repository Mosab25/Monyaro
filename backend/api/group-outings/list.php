<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/response.php';

$userId = requireAuth();
$stmt = db()->prepare('SELECT id, date, total_amount, my_share, i_paid, net_amount, participants, expenses, settlement, created_at FROM group_outings WHERE user_id = ? ORDER BY date DESC, id DESC LIMIT 50');
$stmt->execute([$userId]);

jsonResponse(['ok' => true, 'group_outings' => $stmt->fetchAll()]);
