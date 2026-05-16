import { useMemo, useState, useSyncExternalStore } from 'react';
import { Brain, CircleDollarSign, TrendingDown, TrendingUp, WalletCards } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AppHeader from '../../components/AppHeader.jsx';
import CategoryBar from '../../components/CategoryBar.jsx';
import MetricCard from '../../components/MetricCard.jsx';
import { useI18n } from '../../i18n/useI18n.js';
import { getMoneySnapshot, moneyStore } from '../../store/moneyStore.js';
import { getPlanningSnapshot, planningStore } from '../../store/planningStore.js';
import { formatMoney } from '../../utils/currency.js';
import { isSameDay, isSameMonth, isThisWeek } from '../../utils/dates.js';

const periods = [
  { id: 'day', ar: 'يوم', en: 'Day' },
  { id: 'week', ar: 'أسبوع', en: 'Week' },
  { id: 'month', ar: 'شهر', en: 'Month' },
  { id: 'year', ar: 'سنة', en: 'Year' }
];

const toneColors = {
  income: '#34F5A8',
  expense: '#FF4D8D',
  net: '#C4ACDE',
  avg: '#715296'
};

export default function Stats({ settings, setActiveView }) {
  const { t, lang } = useI18n();
  const { transactions } = useSyncExternalStore(moneyStore.subscribe, getMoneySnapshot, getMoneySnapshot);
  const planning = useSyncExternalStore(planningStore.subscribe, getPlanningSnapshot, getPlanningSnapshot);
  const [period, setPeriod] = useState('month');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const categories = useMemo(() => ['All', ...new Set(transactions.map((tx) => tx.category).filter(Boolean))], [transactions]);

  const filtered = useMemo(() => {
    const now = new Date();
    return transactions.filter((tx) => {
      const txDate = new Date(`${tx.date}T00:00:00`);
      const inPeriod =
        period === 'day'
          ? isSameDay(tx.date, now)
          : period === 'week'
            ? isThisWeek(tx.date, now)
            : period === 'month'
              ? isSameMonth(tx.date, now)
              : txDate.getFullYear() === now.getFullYear();

      return inPeriod && (categoryFilter === 'All' || tx.category === categoryFilter);
    });
  }, [categoryFilter, period, transactions]);

  const periodSummary = useMemo(() => moneyStore.calculateSummary(filtered), [filtered]);
  const trendData = useMemo(() => buildTrendData(filtered), [filtered]);
  const topMax = periodSummary.topCategories[0]?.amount || 0;
  const savedPercent = periodSummary.monthIncome ? Math.round((periodSummary.saved / periodSummary.monthIncome) * 100) : 0;
  const insights = useMemo(() => buildInsights({ summary: periodSummary, savedPercent, lang }), [lang, periodSummary, savedPercent]);

  return (
    <div className="stagger monyaro-page space-y-5">
      <AppHeader
        title={lang === 'ar' ? 'التحليلات' : 'Insights'}
        subtitle={lang === 'ar' ? 'افهم أين تذهب أموالك' : 'Understand where your money goes'}
        onSettings={() => setActiveView('account')}
      />

      <section className="grid grid-cols-4 gap-1 rounded-full border border-white/10 bg-surface/80 p-1 backdrop-blur-xl">
        {periods.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPeriod(item.id)}
            className={`chip-button min-h-10 rounded-full px-2 text-xs font-semibold ${period === item.id ? 'bg-highlight text-lavender-white shadow-glow' : 'text-muted'}`}
          >
            {lang === 'ar' ? item.ar : item.en}
          </button>
        ))}
      </section>

      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <SummaryCard icon={TrendingUp} label={t('income')} value={periodSummary.monthIncome} settings={settings} color={toneColors.income} />
        <SummaryCard icon={TrendingDown} label={t('expenses')} value={periodSummary.monthExpense} settings={settings} color={toneColors.expense} />
        <SummaryCard icon={CircleDollarSign} label={t('saved')} value={periodSummary.saved} settings={settings} color={toneColors.net} />
        <SummaryCard icon={WalletCards} label={t('averageDaily')} value={periodSummary.monthExpense / 30} settings={settings} color={toneColors.avg} />
      </section>

      <section className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategoryFilter(item)}
            className={`chip-button min-h-10 shrink-0 rounded-full px-3 text-sm ${categoryFilter === item ? 'bg-info text-white shadow-[0_12px_28px_rgba(112,48,239,0.18)]' : 'text-muted'}`}
          >
            {item}
          </button>
        ))}
      </section>

      <section className="metric-card rounded-lg p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-muted">{lang === 'ar' ? 'اتجاه الإنفاق' : 'Spending trend'}</p>
            <h2 className="text-base font-semibold text-white">{lang === 'ar' ? 'الدخل مقابل المصروفات' : 'Income vs expenses'}</h2>
          </div>
          <span className="amount-mono text-sm font-semibold text-expense">{formatMoney(periodSummary.monthExpense, settings)}</span>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#C4ACDE', fontSize: 11 }} />
              <YAxis hide domain={[0, 'dataMax + 100']} />
              <Tooltip content={<ChartTooltip settings={settings} />} cursor={{ stroke: 'rgba(255,255,255,0.12)' }} />
              <Line type="monotone" dataKey="expense" stroke={toneColors.expense} strokeWidth={3} dot={{ r: 2.5, fill: toneColors.expense }} activeDot={{ r: 5, fill: toneColors.expense }} animationDuration={520} />
              <Line type="monotone" dataKey="income" stroke={toneColors.income} strokeWidth={3} dot={{ r: 2.5, fill: toneColors.income }} activeDot={{ r: 5, fill: toneColors.income }} animationDuration={520} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <article className="metric-card rounded-lg p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">{t('topCategories')}</h3>
            <span className="text-xs text-muted">{periodSummary.topCategories.length}</span>
          </div>
          {periodSummary.topCategories.length > 0 ? (
            <div className="space-y-3">
              {periodSummary.topCategories.slice(0, 5).map((item) => (
                <CategoryBar key={item.category} item={item} max={topMax} settings={settings} />
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-white/8 bg-white/5 p-4 text-sm text-muted">{t('emptyHistory')}</p>
          )}
        </article>

        <article className="space-y-3">
          <div className="flex items-center gap-2">
            <Brain size={18} className="text-soft-lavender" />
            <h3 className="text-sm font-semibold text-white">{lang === 'ar' ? 'ملاحظات ذكية' : 'Smart insights'}</h3>
          </div>
          {insights.map((insight) => (
            <p key={insight} className="metric-card rounded-lg p-3 text-sm text-white/84">
              {insight}
            </p>
          ))}
        </article>
      </section>

      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <MetricCard label={t('outings')} value={periodSummary.outings.count} settings={settings} money={false} />
        <MetricCard label={t('spent')} value={periodSummary.outings.total} settings={settings} tone="expense" />
        <MetricCard label={t('outingAverage')} value={periodSummary.outings.average} settings={settings} />
        <MetricCard label={lang === 'ar' ? 'خروجات جماعية' : 'Group outings'} value={planning.groupSummary.count} settings={settings} money={false} />
      </section>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, settings, color }) {
  return (
    <article className="metric-card rounded-lg p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ color, background: `${color}18`, boxShadow: `0 0 16px ${color}22` }}>
          <Icon size={17} />
        </span>
      </div>
      <p className="label-sm text-muted">{label}</p>
      <p className="amount-mono money-ltr mt-2 text-lg font-semibold" style={{ color }}>
        {formatMoney(value, settings)}
      </p>
    </article>
  );
}

function buildInsights({ summary, savedPercent, lang }) {
  const topCategory = summary.topCategories[0]?.category;
  if (lang === 'ar') {
    return [
      topCategory ? `أكثر بند صرف لديك في هذه الفترة هو ${topCategory}.` : 'لا توجد بيانات كافية لتحديد أعلى بند صرف.',
      `نسبة التوفير الحالية تقريبًا ${savedPercent}% من الدخل.`,
      summary.outings.count > 0 ? `لديك ${summary.outings.count} خروجات بمتوسط ${summary.outings.average.toFixed(0)}.` : 'لا توجد بيانات كافية عن خروجاتك في الفترة المختارة.'
    ];
  }
  return [
    topCategory ? `${topCategory} is your highest spending category in this period.` : 'There is not enough data to detect your top category yet.',
    `Your current saving rate is around ${savedPercent}% of income.`,
    summary.outings.count > 0 ? `You have ${summary.outings.count} outings with an average of ${summary.outings.average.toFixed(0)}.` : 'No outing data yet for this period.'
  ];
}

function buildTrendData(transactions) {
  const buckets = new Map();
  transactions.forEach((tx) => {
    const label = tx.date?.slice(5) || 'Now';
    const current = buckets.get(label) || { label, income: 0, expense: 0 };
    if (tx.type === 'deposit') current.income += Number(tx.amount || 0);
    else current.expense += Number(tx.amount || 0);
    buckets.set(label, current);
  });
  const data = [...buckets.values()].sort((a, b) => a.label.localeCompare(b.label));
  return data.length ? data : [{ label: 'Now', income: 0, expense: 0 }];
}

function ChartTooltip({ active, payload, label, settings }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/10 bg-base/95 px-3 py-2 text-xs shadow-2xl backdrop-blur-xl">
      <p className="font-semibold text-white">{label || payload[0]?.name}</p>
      {payload.map((item) => (
        <p key={item.dataKey || item.name} className="mt-1 amount-mono" style={{ color: item.color || item.fill }}>
          {item.name}: {formatMoney(item.value || 0, settings)}
        </p>
      ))}
    </div>
  );
}
