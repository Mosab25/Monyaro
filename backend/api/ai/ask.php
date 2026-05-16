<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/csrf.php';
require_once __DIR__ . '/../helpers/rate_limit.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/validation.php';

requireCsrf();
$userId = getCurrentUserId();
$data = requestJson();

$question = cleanText((string) ($data['question'] ?? $data['message'] ?? ''), 300);
if ($question === '') {
    errorResponse('Question is required', 422);
}

enforceAiRateLimit($userId);

$language = normalizeLanguage((string) ($data['language'] ?? 'en'));
$conversation = sanitizeConversation($data['conversation'] ?? []);
$clientSummary = sanitizeFinancialSummary($data['financialSummary'] ?? $data['summary'] ?? []);
$serverSummary = $userId ? buildServerSummary($userId) : null;
$summary = mergeSummary($clientSummary, $serverSummary);

if (!GROQ_API_KEY) {
    jsonResponse([
        'ok' => true,
        'answer' => generateLocalAiFallback($question, $language, $summary, $conversation),
        'source' => 'local_fallback'
    ]);
}

try {
    $answer = askGroq($question, $language, $summary, $conversation);
    jsonResponse(['ok' => true, 'answer' => $answer, 'source' => 'groq']);
} catch (Throwable $error) {
    error_log('Monyaro AI error: ' . $error->getMessage());
    jsonResponse([
        'ok' => true,
        'answer' => generateLocalAiFallback($question, $language, $summary, $conversation),
        'source' => 'local_fallback'
    ]);
}

function normalizeLanguage(string $language): string
{
    $lang = strtolower(trim($language));
    return str_starts_with($lang, 'ar') ? 'ar' : 'en';
}

function sanitizeConversation(mixed $conversation): array
{
    if (!is_array($conversation)) {
        return [];
    }

    $safe = [];
    foreach (array_slice($conversation, -6) as $message) {
        if (!is_array($message)) {
            continue;
        }
        $role = strtolower(trim((string) ($message['role'] ?? '')));
        if ($role === 'ai') {
            $role = 'assistant';
        }
        if (!in_array($role, ['user', 'assistant'], true)) {
            continue;
        }

        $content = cleanText((string) ($message['content'] ?? $message['text'] ?? ''), 500);
        if ($content === '') {
            continue;
        }

        $safe[] = [
            'role' => $role,
            'content' => $content,
            'createdAt' => cleanText((string) ($message['createdAt'] ?? ''), 40),
        ];
    }

    return $safe;
}

function sanitizeFinancialSummary(mixed $summary): array
{
    if (!is_array($summary)) {
        $summary = [];
    }

    $topCategories = $summary['topCategories'] ?? $summary['top_categories'] ?? [];
    $safeCategories = [];
    if (is_array($topCategories)) {
        foreach (array_slice($topCategories, 0, 5) as $item) {
            if (!is_array($item)) {
                continue;
            }
            $category = cleanText((string) ($item['category'] ?? ''), 80);
            if ($category === '') {
                continue;
            }
            $safeCategories[] = [
                'category' => $category,
                'amount' => round((float) ($item['amount'] ?? 0), 2),
            ];
        }
    }

    $outing = $summary['outingStats'] ?? $summary['outings'] ?? [];
    $budgets = $summary['budgets'] ?? [];
    $goals = $summary['goals'] ?? [];

    return [
        'balance' => round((float) ($summary['balance'] ?? 0), 2),
        'income' => round((float) ($summary['income'] ?? $summary['monthIncome'] ?? $summary['month_income'] ?? 0), 2),
        'expenses' => round((float) ($summary['expenses'] ?? $summary['monthExpense'] ?? $summary['month_expense'] ?? 0), 2),
        'net' => round((float) ($summary['net'] ?? $summary['monthNet'] ?? 0), 2),
        'topCategories' => $safeCategories,
        'outingStats' => [
            'count' => (int) ($outing['count'] ?? 0),
            'total' => round((float) ($outing['total'] ?? 0), 2),
            'average' => round((float) ($outing['average'] ?? 0), 2),
            'highest' => round((float) ($outing['highest'] ?? 0), 2),
        ],
        'budgets' => sanitizeBudgets($budgets),
        'goals' => sanitizeGoals($goals),
    ];
}

function sanitizeBudgets(mixed $budgets): array
{
    if (!is_array($budgets)) {
        return [];
    }
    $safe = [];
    foreach (array_slice($budgets, 0, 12) as $budget) {
        if (!is_array($budget)) {
            continue;
        }
        $category = cleanText((string) ($budget['category'] ?? ''), 80);
        if ($category === '') {
            continue;
        }
        $safe[] = [
            'category' => $category,
            'limit' => round((float) ($budget['limit'] ?? $budget['monthly_limit'] ?? 0), 2),
        ];
    }
    return $safe;
}

function sanitizeGoals(mixed $goals): array
{
    if (!is_array($goals)) {
        return [];
    }
    $safe = [];
    foreach (array_slice($goals, 0, 12) as $goal) {
        if (!is_array($goal)) {
            continue;
        }
        $title = cleanText((string) ($goal['title'] ?? ''), 80);
        if ($title === '') {
            continue;
        }
        $safe[] = [
            'title' => $title,
            'target' => round((float) ($goal['target'] ?? $goal['target_amount'] ?? 0), 2),
            'current' => round((float) ($goal['current'] ?? $goal['current_amount'] ?? 0), 2),
        ];
    }
    return $safe;
}

function mergeSummary(array $clientSummary, ?array $serverSummary): array
{
    if (!$serverSummary) {
        return $clientSummary;
    }

    return [
        'balance' => $serverSummary['balance'],
        'income' => $serverSummary['income'],
        'expenses' => $serverSummary['expenses'],
        'net' => $serverSummary['net'],
        'topCategories' => $serverSummary['topCategories'],
        'outingStats' => $serverSummary['outingStats'],
        'budgets' => $clientSummary['budgets'],
        'goals' => $clientSummary['goals'],
    ];
}

function buildServerSummary(int $userId): array
{
    $totalsStmt = db()->prepare(
        "SELECT
          COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE -amount END), 0) AS balance,
          COALESCE(SUM(CASE WHEN type = 'deposit' AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN amount ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'withdrawal' AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN amount ELSE 0 END), 0) AS expenses
        FROM transactions
        WHERE user_id = ?"
    );
    $totalsStmt->execute([$userId]);
    $totals = $totalsStmt->fetch() ?: [];

    $categoryStmt = db()->prepare(
        "SELECT category, COALESCE(SUM(amount), 0) AS amount
        FROM transactions
        WHERE user_id = ? AND type = 'withdrawal' AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
        GROUP BY category
        ORDER BY amount DESC
        LIMIT 5"
    );
    $categoryStmt->execute([$userId]);
    $categories = $categoryStmt->fetchAll() ?: [];

    $outingStmt = db()->prepare(
        "SELECT
          COALESCE(COUNT(*), 0) AS count,
          COALESCE(SUM(amount), 0) AS total,
          COALESCE(AVG(amount), 0) AS average,
          COALESCE(MAX(amount), 0) AS highest
        FROM transactions
        WHERE user_id = ? AND type = 'withdrawal' AND source IN ('outing', 'group_outing')
          AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')"
    );
    $outingStmt->execute([$userId]);
    $outing = $outingStmt->fetch() ?: [];

    $safeCategories = array_map(
        fn(array $item): array => [
            'category' => cleanText((string) ($item['category'] ?? ''), 80),
            'amount' => round((float) ($item['amount'] ?? 0), 2),
        ],
        $categories
    );
    $safeCategories = array_values(array_filter($safeCategories, fn(array $item): bool => $item['category'] !== ''));

    $balance = round((float) ($totals['balance'] ?? 0), 2);
    $income = round((float) ($totals['income'] ?? 0), 2);
    $expenses = round((float) ($totals['expenses'] ?? 0), 2);

    return [
        'balance' => $balance,
        'income' => $income,
        'expenses' => $expenses,
        'net' => round($income - $expenses, 2),
        'topCategories' => $safeCategories,
        'outingStats' => [
            'count' => (int) ($outing['count'] ?? 0),
            'total' => round((float) ($outing['total'] ?? 0), 2),
            'average' => round((float) ($outing['average'] ?? 0), 2),
            'highest' => round((float) ($outing['highest'] ?? 0), 2),
        ],
    ];
}

function askGroq(string $question, string $language, array $summary, array $conversation): string
{
    $system = "You are Monyaro AI, a smart financial assistant inside a personal money tracking app.\n"
        . "Rules:\n"
        . "- Reply in the user's selected language.\n"
        . "- If Arabic, use Egyptian Arabic.\n"
        . "- Keep answers short, practical, and friendly.\n"
        . "- Use the provided financial summary only.\n"
        . "- Use recent conversation context for follow-up questions.\n"
        . "- Do not provide investment, tax, loan, or legal advice.\n"
        . "- Do not invent exact numbers that are not in the summary.\n"
        . "- If data is insufficient, say what is missing.";

    $messages = [
        ['role' => 'system', 'content' => $system],
        ['role' => 'system', 'content' => 'Financial summary: ' . json_encode($summary, JSON_UNESCAPED_UNICODE)],
    ];

    foreach ($conversation as $message) {
        $messages[] = [
            'role' => $message['role'],
            'content' => $message['content'],
        ];
    }

    $messages[] = ['role' => 'user', 'content' => $question];

    $payload = json_encode([
        'model' => GROQ_MODEL,
        'messages' => $messages,
        'temperature' => 0.35,
        'max_tokens' => 280,
    ], JSON_UNESCAPED_UNICODE);

    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\nAuthorization: Bearer " . GROQ_API_KEY . "\r\n",
            'content' => $payload,
            'timeout' => 20,
        ],
    ]);

    $raw = @file_get_contents('https://api.groq.com/openai/v1/chat/completions', false, $context);
    $data = json_decode($raw ?: '{}', true);
    $answer = trim((string) ($data['choices'][0]['message']['content'] ?? ''));
    if ($answer === '') {
        throw new RuntimeException('Empty Groq response');
    }
    return $answer;
}

function generateLocalAiFallback(string $question, string $language, array $summary, array $conversation): string
{
    $intent = detectIntent($question, $language);
    if ($intent === 'amount_followup') {
        $intent = inferContextIntent($conversation, $language, $question);
    }

    $top = $summary['topCategories'][0] ?? null;
    $net = round((float) ($summary['net'] ?? ($summary['income'] - $summary['expenses'])), 2);
    $outing = $summary['outingStats'] ?? ['count' => 0, 'total' => 0, 'average' => 0, 'highest' => 0];

    if ($language === 'ar') {
        if ($intent === 'greeting') {
            return 'تمام، جاهز أساعدك تراجع مصاريفك أو تحلل فلوسك.';
        }
        if ($intent === 'savings') {
            return "صافي التوفير عندك حاليًا " . formatAmount($net) . " EGP. لو عايز تزوده، ابدأ بتقليل أعلى بند صرف.";
        }
        if ($intent === 'spending') {
            if (!$top) {
                return 'لا توجد بيانات كافية عن المصروفات في الفترة الحالية.';
            }
            return "أكتر بند صرفت عليه هو {$top['category']} بإجمالي " . formatAmount((float) $top['amount']) . " EGP.";
        }
        if ($intent === 'amount_followup') {
            if ($top) {
                return "{$top['category']} بإجمالي " . formatAmount((float) $top['amount']) . " EGP.";
            }
            return 'ممكن تحدد تقصد مبلغ أي بند؟';
        }
        if ($intent === 'outing') {
            if ((int) ($outing['count'] ?? 0) > 0) {
                return "عندك {$outing['count']} خروجات بإجمالي " . formatAmount((float) $outing['total']) . " EGP ومتوسط " . formatAmount((float) $outing['average']) . " EGP.";
            }
            return 'لا توجد بيانات كافية عن خروجاتك حتى الآن.';
        }
        if ($intent === 'budget') {
            $firstBudget = $summary['budgets'][0] ?? null;
            if ($firstBudget) {
                return "الميزانية الأقرب عندك هي {$firstBudget['category']} بحد " . formatAmount((float) $firstBudget['limit']) . " EGP.";
            }
            return 'لا توجد ميزانيات مضبوطة حاليًا.';
        }
        return 'تحب أراجع المصروفات، التوفير، الميزانيات، ولا خروجاتك؟';
    }

    if ($intent === 'greeting') {
        return "I'm good — ready to help you review your spending.";
    }
    if ($intent === 'savings') {
        return 'Your current net saving is ' . formatAmount($net) . ' EGP. Reduce your top expense category to improve it.';
    }
    if ($intent === 'spending') {
        if (!$top) {
            return 'There is not enough spending data in the selected period yet.';
        }
        return "Your top spending category is {$top['category']} with " . formatAmount((float) $top['amount']) . ' EGP.';
    }
    if ($intent === 'amount_followup') {
        if ($top) {
            return "{$top['category']} totals " . formatAmount((float) $top['amount']) . ' EGP.';
        }
        return 'Can you specify which amount you want?';
    }
    if ($intent === 'outing') {
        if ((int) ($outing['count'] ?? 0) > 0) {
            return "You have {$outing['count']} outings totaling " . formatAmount((float) $outing['total']) . ' EGP.';
        }
        return 'There is no outing data yet.';
    }
    if ($intent === 'budget') {
        $firstBudget = $summary['budgets'][0] ?? null;
        if ($firstBudget) {
            return "Your nearest budget is {$firstBudget['category']} with a " . formatAmount((float) $firstBudget['limit']) . ' EGP limit.';
        }
        return 'No budgets are set yet.';
    }
    return 'Tell me if you want spending, savings, budget, or outing analysis.';
}

function inferContextIntent(array $conversation, string $language, string $currentQuestion): string
{
    $current = mb_strtolower(trim($currentQuestion), 'UTF-8');
    for ($i = count($conversation) - 1; $i >= 0; $i--) {
        $message = $conversation[$i];
        $role = $message['role'] ?? '';
        $content = mb_strtolower(trim((string) ($message['content'] ?? '')), 'UTF-8');
        if ($content === '') {
            continue;
        }

        if ($role === 'user') {
            if ($content === $current) {
                continue;
            }
            $intent = detectIntent($content, $language);
            if ($intent !== 'general' && $intent !== 'amount_followup') {
                return $intent;
            }
        }

        if ($role === 'assistant') {
            $assistantIntent = detectAssistantIntent($content, $language);
            if ($assistantIntent !== 'general') {
                return $assistantIntent;
            }
        }
    }
    return 'amount_followup';
}

function detectAssistantIntent(string $content, string $language): string
{
    if ($language === 'ar') {
        if (preg_match('/(توفير|ادخار|صافي)/u', $content)) return 'savings';
        if (preg_match('/(أكتر بند|أكثر بند|تصنيف|مصروفات|إنفاق)/u', $content)) return 'spending';
        if (preg_match('/(خروجات|خروج|نزلة|نزلات)/u', $content)) return 'outing';
        if (preg_match('/(ميزانية|حد)/u', $content)) return 'budget';
        if (preg_match('/(egp|جنيه|[0-9])/u', $content)) return 'spending';
        return 'general';
    }

    if (preg_match('/(saving|net save|saved)/i', $content)) return 'savings';
    if (preg_match('/(top spending|category|expenses|spending)/i', $content)) return 'spending';
    if (preg_match('/(outing|going out)/i', $content)) return 'outing';
    if (preg_match('/(budget|limit)/i', $content)) return 'budget';
    if (preg_match('/(egp|usd|eur|[0-9])/i', $content)) return 'spending';
    return 'general';
}

function detectIntent(string $question, string $language): string
{
    $q = mb_strtolower(trim($question), 'UTF-8');
    if ($q === '') {
        return 'general';
    }

    if ($language === 'ar') {
        if (preg_match('/(أهلا|اهلا|مرحبا|ازيك|كيف حالك|عامل ايه|عامل إيه|تمام|صباح الخير|مساء الخير)/u', $q)) return 'greeting';
        if (preg_match('/(توفير|أوفر|اوفر|ادخار|أحوش|احوش|صافي|saved)/u', $q)) return 'savings';
        if (preg_match('/(مصروفات|صرف|صرفت|إنفاق|انفاق|expenses|spending)/u', $q)) return 'spending';
        if (preg_match('/(كام|كم|قد ايه|قد إيه|amount|how much)/u', $q)) return 'amount_followup';
        if (preg_match('/(خروجاتك|نزهة|نزهات|خروج|خروجة|خروجات|نزلة|نزلات|outing|outings)/u', $q)) return 'outing';
        if (preg_match('/(ميزانية|budget|limit)/u', $q)) return 'budget';
        return 'general';
    }

    if (preg_match('/(hi|hello|how are you|good morning|good evening)/i', $q)) return 'greeting';
    if (preg_match('/(save|saving|saved|net)/i', $q)) return 'savings';
    if (preg_match('/(expense|spending|spent|category)/i', $q)) return 'spending';
    if (preg_match('/(how much|amount)/i', $q)) return 'amount_followup';
    if (preg_match('/(outing|going out)/i', $q)) return 'outing';
    if (preg_match('/(budget|limit)/i', $q)) return 'budget';
    return 'general';
}

function formatAmount(float $value): string
{
    $rounded = round($value, 2);
    if (floor($rounded) === $rounded) {
        return number_format($rounded, 0, '.', ',');
    }
    return number_format($rounded, 2, '.', ',');
}
