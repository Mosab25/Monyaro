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
    const financialSummary = buildSafeFinancialSummary(summary, planning);
    setMessages((items) => [...items, userMessage]);
    setQuestion('');
    setErrorText('');
    setIsLoading(true);

    try {
      const me = await fetch('/api/auth/me.php', { credentials: 'include' }).then((res) => res.json());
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

      const answer = typeof data.answer === 'string' ? data.answer.trim() : '';
      if (!answer) throw new Error(lang === 'ar' ? 'الرد من المساعد غير صالح.' : 'Invalid AI response.');

      setMessages((items) => [...items, { role: 'assistant', content: answer, createdAt: new Date().toISOString() }]);
    } catch (error) {
      const offlineMessage = buildOfflineFallback(clean, lang, financialSummary, nextConversation);
      setMessages((items) => [...items, { role: 'assistant', content: offlineMessage, createdAt: new Date().toISOString() }]);
      setErrorText(
        lang === 'ar'
          ? 'الخادم غير متاح الآن. تم استخدام رد محلي ذكي.'
          : 'Backend is unavailable right now. A local smart fallback was used.'
      );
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

function buildOfflineFallback(question, lang, summary, conversation) {
  const intent = detectIntent(question, lang);
  const resolvedIntent = intent === 'amount_followup' ? inferContextIntent(conversation, lang) : intent;
  const top = summary.topCategories?.[0];

  if (lang === 'ar') {
    if (resolvedIntent === 'greeting') return 'تمام، جاهز أساعدك تراجع مصاريفك أو تحلل فلوسك.';
    if (resolvedIntent === 'savings') return `صافي التوفير الحالي عندك ${formatNumber(summary.net)} EGP.`;
    if (resolvedIntent === 'spending') {
      if (!top) return 'لا توجد بيانات مصروفات كافية الآن.';
      return `أكثر بند إنفاق لديك هو ${top.category} بإجمالي ${formatNumber(top.amount)} EGP.`;
    }
    if (resolvedIntent === 'amount_followup') {
      if (top) return `${top.category} بإجمالي ${formatNumber(top.amount)} EGP.`;
      return 'هل تقصد مبلغ أي بند بالتحديد؟';
    }
    if (resolvedIntent === 'outing') {
      if (summary.outingStats?.count > 0) return `لديك ${summary.outingStats.count} خروجات بإجمالي ${formatNumber(summary.outingStats.total)} EGP.`;
      return 'لا توجد بيانات خروجات كافية حتى الآن.';
    }
    if (resolvedIntent === 'budget') {
      const budget = summary.budgets?.[0];
      if (budget) return `أقرب ميزانية لديك ${budget.category} بحد ${formatNumber(budget.limit)} EGP.`;
      return 'لا توجد ميزانيات مضبوطة حاليًا.';
    }
    return 'حدد لي: تحليل المصروفات، التوفير، الميزانيات، أو الخروجات.';
  }

  if (resolvedIntent === 'greeting') return "I'm good — ready to help you review your spending.";
  if (resolvedIntent === 'savings') return `Your current net saving is ${formatNumber(summary.net)} EGP.`;
  if (resolvedIntent === 'spending') {
    if (!top) return 'There is not enough spending data yet.';
    return `Your top spending category is ${top.category} with ${formatNumber(top.amount)} EGP.`;
  }
  if (resolvedIntent === 'amount_followup') {
    if (top) return `${top.category} totals ${formatNumber(top.amount)} EGP.`;
    return 'Can you specify which amount you want?';
  }
  if (resolvedIntent === 'outing') {
    if (summary.outingStats?.count > 0) return `You have ${summary.outingStats.count} outings totaling ${formatNumber(summary.outingStats.total)} EGP.`;
    return 'There is no outing data yet.';
  }
  if (resolvedIntent === 'budget') {
    const budget = summary.budgets?.[0];
    if (budget) return `Your nearest budget is ${budget.category} with ${formatNumber(budget.limit)} EGP limit.`;
    return 'No budgets are set yet.';
  }
  return 'Tell me if you want spending, savings, budget, or outing analysis.';
}

function inferContextIntent(conversation, lang) {
  const recent = [...conversation].reverse();
  for (const item of recent) {
    if (!item || typeof item.content !== 'string') continue;
    const intent = detectIntent(item.content, lang);
    if (intent !== 'general' && intent !== 'amount_followup') return intent;
  }
  return 'amount_followup';
}

function detectIntent(question, lang) {
  const q = String(question || '').toLowerCase().trim();
  if (!q) return 'general';

  const ar = {
    greeting: /(اهلا|أهلا|مرحبا|ازيك|كيف حالك|عامل ايه|عامل إيه|تمام|صباح الخير|مساء الخير)/,
    savings: /(توفير|أوفر|اوفر|ادخار|أحوش|احوش|صافي|saved)/,
    spending: /(مصروفات|صرف|صرفت|إنفاق|انفاق|expenses|spending)/,
    amount: /(كام|كم|قد ايه|قد إيه|amount|how much)/,
    outing: /(خروجاتك|خروج|خروجة|خروجات|نزلة|نزلات|outing|outings)/,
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
