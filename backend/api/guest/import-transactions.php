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
$items = is_array($data['transactions'] ?? null) ? $data['transactions'] : [];
$imported = 0;
$pdo = db();
$stmt = $pdo->prepare(
    'INSERT INTO transactions (user_id, type, amount, category, note, source, metadata, date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);

foreach ($items as $item) {
    if (!is_array($item)) {
        continue;
    }

    $type = $item['type'] ?? '';
    $amount = (float) ($item['amount'] ?? 0);
    $date = (string) ($item['date'] ?? '');
    if (!in_array($type, ['deposit', 'withdrawal'], true) || $amount <= 0 || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        continue;
    }

    $payload = validateTransactionPayload($item);
    $stmt->execute([$userId, $payload['type'], $payload['amount'], $payload['category'], $payload['note'], $payload['source'], $payload['metadata'], $payload['date']]);
    $imported++;
}

jsonResponse(['ok' => true, 'imported_count' => $imported]);
