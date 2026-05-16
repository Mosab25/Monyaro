<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/csrf.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/validation.php';

requireCsrf();
$userId = requireAuth();
$data = requestJson();
$participants = $data['participants'] ?? [];
$expenses = $data['expenses'] ?? [];
$settlement = $data['settlement'] ?? [];

if (!is_array($participants) || count($participants) < 2 || count($participants) > 10) {
    errorResponse('Invalid participants', 422);
}

$total = (float) ($data['total_amount'] ?? 0);
$myShare = (float) ($data['my_share'] ?? 0);
$iPaid = (float) ($data['i_paid'] ?? 0);
$net = (float) ($data['net_amount'] ?? 0);
if ($total <= 0 || $myShare < 0 || $iPaid < 0) {
    errorResponse('Invalid group outing amounts', 422);
}

$pdo = db();
$stmt = $pdo->prepare(
    'INSERT INTO group_outings (user_id, date, total_amount, my_share, i_paid, net_amount, participants, expenses, settlement)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
);
$stmt->execute([
    $userId,
    $data['date'] ?? date('Y-m-d'),
    $total,
    $myShare,
    $iPaid,
    $net,
    json_encode($participants, JSON_UNESCAPED_UNICODE),
    json_encode($expenses, JSON_UNESCAPED_UNICODE),
    json_encode($settlement, JSON_UNESCAPED_UNICODE),
]);

jsonResponse(['ok' => true, 'id' => (int) $pdo->lastInsertId()], 201);
