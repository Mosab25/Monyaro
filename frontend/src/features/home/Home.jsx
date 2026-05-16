import { useEffect, useState, useSyncExternalStore } from 'react';
import { Brain, CircleDashed, Gauge, Target } from 'lucide-react';
import AppHeader from '../../components/AppHeader.jsx';
import BottomSheet from '../../components/BottomSheet.jsx';
import CategoryBar from '../../components/CategoryBar.jsx';
import QuickActions from '../../components/QuickActions.jsx';
import TransactionCard from '../../components/TransactionCard.jsx';
import WalletCard from '../../components/WalletCard.jsx';
import { useI18n } from '../../i18n/useI18n.js';
import { getMoneySnapshot, moneyStore } from '../../store/moneyStore.js';
import { formatMoney } from '../../utils/currency.js';

export default function Home({ setActiveView, settings }) {
  const { t, lang } = useI18n();
  const { transactions, summary } = useSyncExternalStore(moneyStore.subscribe, getMoneySnapshot, getMoneySnapshot);
  const [sheetMode, setSheetMode] = useState(null);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const topMax = summary.topCategories[0]?.amount || 0;
  const today = new Date().toISOString().slice(0, 10);
  const dailySpent = transactions
    .filter((transaction) => transaction.type === 'withdrawal' && transaction.date === today)
    .reduce((total, transaction) => total + Number(transaction.amount || 0), 0);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSkeleton(false), 220);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="stagger monyaro-page space-y-5">
      <AppHeader onSettings={() => setActiveView('account')} />

      {showSkeleton ? <HomeSkeleton /> : <WalletCard summary={summary} settings={settings} />}

      <QuickActions onAdd={() => setSheetMode('add')} onSpend={() => setSheetMode('spend')} onOuting={() => setActiveView('outing')} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.75fr)] lg:items-start">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">{lang === 'ar' ? 'آخر المعاملات' : 'Recent transactions'}</h2>
            <button type="button" onClick={() => setActiveView('history')} className="text-sm font-semibold text-highlight">
              {lang === 'ar' ? 'عرض السجل' : 'View history'}
            </button>
          </div>

          <section className="space-y-2">
            {transactions.slice(0, 4).map((transaction) => (
              <TransactionCard key={transaction.id} transaction={transaction} settings={settings} />
            ))}
            {!transactions.length && <EmptyState title={t('emptyHistory')} message={lang === 'ar' ? 'ابدأ بإضافة أول معاملة.' : 'Start by adding your first transaction.'} />}
          </section>
        </section>

        <section className="space-y-4">
          <article className="metric-card rounded-lg p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">{lang === 'ar' ? 'ملخص الشهر' : 'Monthly summary'}</h3>
              <span className="amount-mono money-ltr text-sm font-semibold text-white">{formatMoney(summary.monthNet, settings)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <MiniMetric label={t('income')} value={summary.monthIncome} settings={settings} tone="income" />
              <MiniMetric label={t('expenses')} value={summary.monthExpense} settings={settings} tone="expense" />
              <MiniMetric label={t('spent')} value={dailySpent} settings={settings} tone="expense" />
              <MiniMetric label={t('saved')} value={summary.saved} settings={settings} tone="income" />
            </div>
          </article>

          <article className="metric-card rounded-lg p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">{t('topCategories')}</h3>
              <button type="button" onClick={() => setActiveView('stats')} className="text-xs font-semibold text-highlight">
                {t('stats')}
              </button>
            </div>
            {summary.topCategories.length > 0 ? (
              <div className="space-y-3">
                {summary.topCategories.slice(0, 3).map((item) => <CategoryBar key={item.category} item={item} max={topMax} settings={settings} />)}
              </div>
            ) : (
              <p className="text-sm text-muted">{t('emptyHistory')}</p>
            )}
          </article>

          <article className="grid grid-cols-3 gap-2 lg:hidden">
            <MiniFeature label={t('askAI')} icon={Brain} onClick={() => setActiveView('ai')} />
            <MiniFeature label={t('goals')} icon={Target} onClick={() => setActiveView('goals')} />
            <MiniFeature label={t('viewBudgets')} icon={Gauge} onClick={() => setActiveView('budgets')} />
          </article>
        </section>
      </div>

      <BottomSheet open={Boolean(sheetMode)} mode={sheetMode} balance={summary.balance} onClose={() => setSheetMode(null)} />
    </div>
  );
}

function HomeSkeleton() {
  return (
    <section className="glass-card rounded-lg p-4">
      <div className="skeleton-line h-4 w-24 rounded" />
      <div className="skeleton-line mt-4 h-10 w-44 rounded" />
      <div className="mt-6 grid grid-cols-2 gap-2">
        <div className="skeleton-line h-16 rounded-lg" />
        <div className="skeleton-line h-16 rounded-lg" />
      </div>
    </section>
  );
}

function MiniFeature({ label, icon: Icon, onClick }) {
  return (
    <button type="button" onClick={onClick} className="action-button flex min-h-14 items-center justify-center gap-2 rounded-lg border border-white/8 bg-white/6 px-2 text-xs font-semibold text-white">
      <Icon size={16} className="text-highlight" />
      <span className="truncate">{label}</span>
    </button>
  );
}

function MiniMetric({ label, value, settings, tone }) {
  const toneClass = tone === 'income' ? 'text-income' : tone === 'expense' ? 'text-expense' : 'text-white';

  return (
    <div className="rounded-lg border border-white/8 bg-black/24 p-2">
      <p className="truncate text-[11px] font-semibold text-muted">{label}</p>
      <p className={`amount-mono money-ltr mt-1 truncate text-sm font-black ${toneClass}`}>{formatMoney(value, settings)}</p>
    </div>
  );
}

function EmptyState({ title, message }) {
  return (
    <div className="empty-state rounded-lg">
      <CircleDashed className="empty-state-icon" aria-hidden="true" />
      <p className="heading-sm">{title}</p>
      <p className="body-sm mt-2 max-w-[16rem] text-muted">{message}</p>
    </div>
  );
}
