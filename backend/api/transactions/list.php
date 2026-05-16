<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/response.php';

$userId = requireAuth();
$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(50, max(1, (int) ($_GET['limit'] ?? 20)));
$offset = ($page - 1) * $limit;
$type = $_GET['type'] ?? null;
$search = trim((string) ($_GET['search'] ?? ''));

$where = ['user_id = ?'];
$params = [$userId];

if (in_array($type, ['deposit', 'withdrawal'], true)) {
    $where[] = 'type = ?';
    $params[] = $type;
}
if ($search !== '') {
    $where[] = '(category LIKE ? OR note LIKE ?)';
    $params[] = '%' . $search . '%';
    $params[] = '%' . $search . '%';
}

$sql = 'SELECT id, type, amount, category, note, source, metadata, date, created_at FROM transactions WHERE '
    . implode(' AND ', $where)
    . ' ORDER BY date DESC, id DESC LIMIT ? OFFSET ?';
$params[] = $limit;
$params[] = $offset;

$stmt = db()->prepare($sql);
$stmt->execute($params);
jsonResponse(['ok' => true, 'transactions' => $stmt->fetchAll(), 'page' => $page, 'limit' => $limit]);
