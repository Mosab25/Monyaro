import { Brain, Send, Sparkles } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore } from 'react';
import AppHeader from '../../components/AppHeader.jsx';
import MetricCard from '../../components/MetricCard.jsx';
import { useI18n } from '../../i18n/useI18n.js';
import { getMoneySnapshot, moneyStore } from '../../store/moneyStore.js';
import { getPlanningSnapshot, planningStore } from '../../store/planningStore.js';

export default function AIChat({ settings, setActiveView }) {
  const { t, lang } = useI18n();
  const { summary } = useSyncExternalStore(moneyStore.subscribe, getMoneySnapshot, getMoneySnapshot);
  const planning = useSyncExternalStore(planningStore.subscribe, getPlanningSnapshot, getPlanningSnapshot);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const insight = useMemo(() => buildInsight(summary, lang), [summary, lang]);

  async function ask(rawQuestion) {
    const clean = String(rawQuestion ?? question).trim();
    if (!clean || isLoading) return;

    const userMessage = { role: 'user', content: clean, createdAt: new Date().toISOString() };
    const nextConversation = [...messages, userMessage].slice(-6);
    setMessages((items) => [...items, userMessage]);
    setQuestion('');
    setErrorText('');
    setIsLoading(true);

    try {
      const me = await fetch('/api/auth/me.php', { credentials: 'include' }).then((res) => res.json());
      const financialSummary = buildSafeFinancialSummary(summary, planning);
      const response = await fetch('/api/ai/ask.php', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': me.csrf_token || ''
        },
        body: JSON.stringify({
          question: clean,
          language: lang,
          conversation: nextConversation,
          financialSummary
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'AI unavailable');

      const answer = typeof data.answer === 'string' && data.answer.trim()
        ? data.answer.trim()
        : buildLocalFallback(clean, lang, financialSummary, nextConversation);

      setMessages((items) => [...items, { role: 'assistant', content: answer, createdAt: new Date().toISOString() }]);
    } catch (error) {
      const fallback = buildLocalFallback(clean, lang, buildSafeFinancialSummary(summary, planning), nextConversation);
      setMessages((items) => [...items, { role: 'assistant', content: fallback, createdAt: new Date().toISOString() }]);
      setErrorText(lang === 'ar' ? 'تم استخدام الرد المحلي بسبب مشكلة مؤقتة في الخدمة.' : 'Using local response due to a temporary service issue.');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="stagger monyaro-page ai-page space-y-4">
      <AppHeader title={t('aiAssistant')} subtitle={t('askAI')} onSettings={() => setActiveView('account')} />

      <section className="ai-hero rounded-lg p-4">
        <div className="flex items-start justify-between gap-3">
          <span className="ai-hero-icon">
            <Brain size={22} />
          </span>
          <span className="ai-status-pill">
            Monyaro AI
          </span>
        </div>
        <p className="mt-5 text-xl font-black leading-snug text-white">{insight}</p>
        <p className="mt-2 text-sm leading-relaxed text-white/72">
          {lang === 'ar' ? 'اسأل عن المصروفات، التوفير، الميزانيات أو خروجاتك.' : 'Ask about spending, savings, budgets, or outings.'}
        </p>
      </section>

      <section className="grid grid-cols-2 gap-2">
        <MetricCard label={t('balance')} value={summary.balance} settings={settings} />
        <MetricCard label={t('expenses')} value={summary.monthExpense} settings={settings} tone="expense" />
      </section>

      <SuggestedPrompts lang={lang} onAsk={ask} disabled={isLoading} />

      <section className="ai-chat-shell rounded-lg p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-white/86">{lang === 'ar' ? 'المحادثة' : 'Conversation'}</p>
          <span className="text-[11px] text-muted">{lang === 'ar' ? 'آخر 6 رسائل للسياق' : 'Last 6 messages for context'}</span>
        </div>

        <div className="ai-chat-scroll space-y-3">
          {!messages.length && (
            <div className="ai-empty">
              <Sparkles size={18} className="shrink-0 text-soft-lavender" />
              <p className="text-sm leading-relaxed text-white/72">
                {lang === 'ar' ? 'اكتب سؤالك وسأحلله باستخدام بياناتك الحالية.' : 'Type your question and I will answer using your current data.'}
              </p>
            </div>
          )}

          {messages.map((message, index) => (
            <article key={`${message.role}_${index}`} className={`ai-bubble ${message.role === 'assistant' ? 'is-ai' : 'is-user'}`}>
              <p>{message.content}</p>
            </article>
          ))}

          {isLoading && (
            <article className="ai-bubble is-ai">
              <p>{lang === 'ar' ? 'جاري التحليل...' : 'Thinking...'}</p>
            </article>
          )}
        </div>
      </section>

      {errorText && (
        <p className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
          {errorText}
        </p>
      )}

      <form
        className="ai-input-bar sticky bottom-28 z-20 flex gap-2 rounded-full p-2"
        onSubmit={(event) => {
          event.preventDefault();
          ask();
        }}
      >
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          className="input-premium h-12 min-w-0 flex-1 rounded-full border border-white/10 bg-black/50 px-4 text-sm text-white outline-none placeholder:text-muted focus:border-info"
          placeholder={lang === 'ar' ? 'اكتب سؤالك...' : 'Ask your question...'}
        />
        <button
          type="submit"
          disabled={isLoading}
          className="primary-button flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-glow disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}

function SuggestedPrompts({ lang, onAsk, disabled }) {
  const prompts = lang === 'ar'
    ? ['التوفير', 'تحليل المصروفات', 'كيف أحسن الميزانية؟', 'خروجاتك هذا الشهر']
    : ['How can I save more?', 'Spending analysis', 'How can I improve my budget?', 'Outings this month'];

  return (
    <section className="ai-chip-row">
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          disabled={disabled}
          onClick={() => onAsk(prompt)}
          className="chip-button min-h-10 shrink-0 rounded-full px-3 text-xs font-semibold text-white/85 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {prompt}
        </button>
      ))}
    </section>
  );
}

function buildSafeFinancialSummary(summary, planning) {
  return {
    balance: Number(summary.balance || 0),
    income: Number(summary.monthIncome || 0),
    expenses: Number(summary.monthExpense || 0),
    net: Number(summary.monthNet || 0),
    topCategories: (summary.topCategories || []).slice(0, 5).map((item) => ({
      category: String(item.category || ''),
      amount: Number(item.amount || 0)
    })),
    outingStats: {
      count: Number(summary.outings?.count || 0),
      total: Number(summary.outings?.total || 0),
      average: Number(summary.outings?.average || 0),
      highest: Number(summary.outings?.highest || 0)
    },
    budgets: (planning.budgets || []).slice(0, 10).map((budget) => ({
      category: String(budget.category || ''),
      limit: Number(budget.monthly_limit || 0)
    })),
    goals: (planning.goals || []).slice(0, 10).map((goal) => ({
      title: String(goal.title || ''),
      target: Number(goal.target_amount || 0),
      current: Number(goal.current_amount || 0)
    }))
  };
}

function buildInsight(summary, lang) {
  const savedPercent = summary.monthIncome ? Math.round((summary.saved / summary.monthIncome) * 100) : 0;
  const top = summary.topCategories[0]?.category;
  if (lang === 'ar') {
    if (!summary.monthIncome && !summary.monthExpense) return 'ابدأ بإضافة بعض المعاملات وسأعطيك تحليلاً أدق.';
    if (top) return `أعلى تصنيف إنفاق لديك هو ${top}.`;
    return `نسبة التوفير الحالية تقارب ${savedPercent}% من دخلك الشهري.`;
  }
  if (!summary.monthIncome && !summary.monthExpense) return 'Add a few transactions and I will give sharper suggestions.';
  if (top) return `${top} is your top spending category right now.`;
  return `Your current saving rate is around ${savedPercent}% this month.`;
}

function buildLocalFallback(question, lang, summary, conversation) {
  const intent = detectIntent(question, lang);
  const contextIntent = intent === 'amount_followup' ? inferContextIntent(conversation, lang) : intent;
  const topCategory = summary.topCategories?.[0];

  if (lang === 'ar') {
    if (contextIntent === 'greeting') return 'مرحبًا، أنا جاهز لمساعدتك في تحليل نفقاتك.';
    if (contextIntent === 'savings') {
      const net = Number(summary.net || (summary.income - summary.expenses) || 0);
      return `صافي التوفير الحالي لديك هو ${formatNumber(net)} EGP.`;
    }
    if (contextIntent === 'spending') {
      if (!topCategory) return 'لا توجد بيانات كافية عن المصروفات في الفترة الحالية.';
      return `أكثر بند صرف لديك هو ${topCategory.category} بإجمالي ${formatNumber(topCategory.amount)} EGP.`;
    }
    if (contextIntent === 'amount_followup') {
      if (topCategory) return `${topCategory.category} بإجمالي ${formatNumber(topCategory.amount)} EGP.`;
      return 'هل يمكنك تحديد المبلغ الذي تريد معرفته؟';
    }
    if (contextIntent === 'outing') {
      if (summary.outingStats?.count > 0) {
        return `لديك ${summary.outingStats.count} خروجات بإجمالي ${formatNumber(summary.outingStats.total)} EGP ومتوسط ${formatNumber(summary.outingStats.average)} EGP.`;
      }
      return 'لا توجد بيانات كافية عن خروجاتك حتى الآن.';
    }
    if (contextIntent === 'budget') {
      if (summary.budgets?.length) {
        const first = summary.budgets[0];
        return `أقرب ميزانية لديك هي ${first.category} بحد ${formatNumber(first.limit)} EGP.`;
      }
      return 'لا توجد ميزانيات محددة حاليًا.';
    }
    return 'هل تود تحليل المصروفات، التوفير، الميزانية أم خروجاتك؟';
  }

  if (contextIntent === 'greeting') return "I'm good — ready to help you review your spending.";
  if (contextIntent === 'savings') {
    const net = Number(summary.net || (summary.income - summary.expenses) || 0);
    return `Your current net saving is ${formatNumber(net)} EGP.`;
  }
  if (contextIntent === 'spending') {
    if (!topCategory) return 'There is not enough spending data for this period yet.';
    return `Your top spending category is ${topCategory.category} with ${formatNumber(topCategory.amount)} EGP.`;
  }
  if (contextIntent === 'amount_followup') {
    if (topCategory) return `${topCategory.category} totals ${formatNumber(topCategory.amount)} EGP.`;
    return 'Can you tell me which amount you want exactly?';
  }
  if (contextIntent === 'outing') {
    if (summary.outingStats?.count > 0) return `You have ${summary.outingStats.count} outings totaling ${formatNumber(summary.outingStats.total)} EGP.`;
    return 'There is no outing data yet.';
  }
  if (contextIntent === 'budget') {
    if (summary.budgets?.length) {
      const first = summary.budgets[0];
      return `Your nearest budget is ${first.category} with a ${formatNumber(first.limit)} EGP limit.`;
    }
    return 'No budgets are set yet.';
  }
  return 'Tell me if you want spending, savings, budget, or outing analysis.';
}

function inferContextIntent(conversation, lang) {
  const recentUsers = [...conversation].reverse().filter((item) => item.role === 'user');
  for (const message of recentUsers) {
    const intent = detectIntent(message.content || '', lang);
    if (intent && intent !== 'amount_followup') return intent;
  }
  return 'amount_followup';
}

function detectIntent(question, lang) {
  const q = String(question || '').toLowerCase().trim();
  if (!q) return 'general';

  const ar = {
    greeting: /(اهلا|أهلا|مرحبا|ازيك|كيف حالك|عامل ايه|تمام|صباح الخير|مساء الخير)/,
    savings: /(توفير|اوفر|أوفر|ادخار|احوش|صافي|saved)/,
    spending: /(مصروفات|صرف|صرفت|انفاق|إنفاق|expenses|spending)/,
    amount: /(كام|كم|قد ايه|قد إيه|amount|how much)/,
    outing: /(خروجاتك|نزهة|نزهات|خروج|خروجة|خروجات|نزلة|نزلات|outing|outings)/,
    budget: /(ميزانية|budget|limit)/
  };

  const en = {
    greeting: /(hi|hello|how are you|good morning|good evening)/,
    savings: /(save|saving|saved|net)/,
    spending: /(expense|spending|spent|category)/,
    amount: /(how much|amount)/,
    outing: /(outing|going out)/,
    budget: /(budget|limit)/
  };

  const matcher = lang === 'ar' ? ar : en;
  if (matcher.greeting.test(q)) return 'greeting';
  if (matcher.savings.test(q)) return 'savings';
  if (matcher.spending.test(q)) return 'spending';
  if (matcher.amount.test(q)) return 'amount_followup';
  if (matcher.outing.test(q)) return 'outing';
  if (matcher.budget.test(q)) return 'budget';
  return 'general';
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
