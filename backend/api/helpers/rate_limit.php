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

function enforceAuthRateLimit(string $action, string $identifier = ''): void
{
    $actionKey = preg_replace('/[^a-z0-9_]/i', '', strtolower($action)) ?: 'auth';
    $emailKey = mb_strtolower(trim($identifier), 'UTF-8');
    $ipKey = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $bucket = hash('sha256', $actionKey . '|' . $ipKey . '|' . $emailKey);

    $windowSeconds = 10 * 60;
    $maxAttempts = 8;
    $now = time();

    if (!isset($_SESSION['auth_rate_limits']) || !is_array($_SESSION['auth_rate_limits'])) {
        $_SESSION['auth_rate_limits'] = [];
    }

    $attempts = $_SESSION['auth_rate_limits'][$bucket] ?? [];
    if (!is_array($attempts)) {
        $attempts = [];
    }

    $recentAttempts = array_values(array_filter(
        $attempts,
        static fn(mixed $timestamp): bool => is_int($timestamp) && $timestamp >= ($now - $windowSeconds)
    ));

    if (count($recentAttempts) >= $maxAttempts) {
        errorResponse('Too many attempts, please try again later.', 429);
    }

    $recentAttempts[] = $now;
    $_SESSION['auth_rate_limits'][$bucket] = $recentAttempts;
}
