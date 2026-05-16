<?php
declare(strict_types=1);

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/response.php';

function enforceAiRateLimit(?int $userId): void
{
    $sessionId = session_id();
    $today = date('Y-m-d');
    $limit = $userId ? 10 : 3;
    $pdo = db();

    $where = $userId ? 'user_id = ? AND date = ?' : 'session_id = ? AND date = ?';
    $params = [$userId ?: $sessionId, $today];
    $stmt = $pdo->prepare("SELECT id, count FROM ai_usage_logs WHERE {$where} LIMIT 1");
    $stmt->execute($params);
    $row = $stmt->fetch();

    if ($row && (int) $row['count'] >= $limit) {
        errorResponse('Daily AI limit reached', 429);
    }

    if ($row) {
        $stmt = $pdo->prepare('UPDATE ai_usage_logs SET count = count + 1 WHERE id = ?');
        $stmt->execute([$row['id']]);
        return;
    }

    $stmt = $pdo->prepare('INSERT INTO ai_usage_logs (user_id, session_id, date, count) VALUES (?, ?, ?, 1)');
    $stmt->execute([$userId, $sessionId, $today]);
}
