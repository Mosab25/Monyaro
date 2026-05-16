<?php
declare(strict_types=1);

require_once __DIR__ . '/response.php';

function requestJson(): array
{
    $raw = file_get_contents('php://input') ?: '{}';
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        errorResponse('Invalid JSON', 400);
    }
    return $data;
}

function cleanText(?string $value, int $limit = 500): string
{
    return mb_substr(trim(strip_tags((string) $value)), 0, $limit);
}

function validateTransactionPayload(array $data): array
{
    $type = $data['type'] ?? '';
    $amount = (float) ($data['amount'] ?? 0);
    $date = $data['date'] ?? date('Y-m-d');
    $source = $data['source'] ?? 'manual';

    if (!in_array($type, ['deposit', 'withdrawal'], true)) {
        errorResponse('Invalid transaction type', 422);
    }
    if ($amount <= 0) {
        errorResponse('Amount must be greater than zero', 422);
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $date)) {
        errorResponse('Invalid date', 422);
    }
    if (!in_array($source, ['manual', 'outing', 'group_outing'], true)) {
        $source = 'manual';
    }

    return [
        'type' => $type,
        'amount' => round($amount, 2),
        'category' => cleanText($data['category'] ?? 'Other', 50) ?: 'Other',
        'note' => cleanText($data['note'] ?? null),
        'source' => $source,
        'metadata' => isset($data['metadata']) ? json_encode($data['metadata'], JSON_UNESCAPED_UNICODE) : null,
        'date' => $date,
    ];
}
