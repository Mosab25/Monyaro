import { Plus, Trash2 } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { useI18n } from '../../i18n/useI18n.js';
import { getMoneySnapshot, moneyStore } from '../../store/moneyStore.js';
import { getPlanningSnapshot, planningStore } from '../../store/planningStore.js';
import { formatMoney } from '../../utils/currency.js';

export default function Budgets({ settings }) {
  const { t } = useI18n();
  const { budgets } = useSyncExternalStore(planningStore.subscribe, getPlanningSnapshot, getPlanningSnapshot);
  const { summary } = useSyncExternalStore(moneyStore.subscribe, getMoneySnapshot, getMoneySnapshot);
  const [category, setCategory] = useState('Food');
  const [limit, setLimit] = useState('');

  function saveBudget() {
    if (!category.trim() || Number(limit) <= 0) return;
    planningStore.addBudget({ category, monthly_limit: Number(limit) });
    setLimit('');
  }

  return (
    <div className="stagger space-y-4">
      <header>
        <p className="text-sm text-muted">{t('moneySettings')}</p>
        <h1 className="text-2xl font-black tracking-normal">{t('viewBudgets')}</h1>
      </header>

      <section className="metric-card space-y-3 rounded-lg border border-white/8 bg-surface/95 p-3">
        <input value={category} onChange={(event) => setCategory(event.target.value)} className="input-premium h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" placeholder={t('category')} />
        <input value={limit} onChange={(event) => setLimit(event.target.value)} inputMode="decimal" className="input-premium h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" placeholder={t('dailyLimit')} />
        <button type="button" onClick={saveBudget} className="primary-button flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-highlight font-black text-white shadow-glow">
          <Plus size={18} />
          {t('save')}
        </button>
      </section>

      {budgets.map((budget) => {
        const spent = summary.topCategories.find((item) => item.category === budget.category)?.amount || 0;
        const percent = budget.monthly_limit ? Math.min((spent / budget.monthly_limit) * 100, 100) : 0;
        return (
          <article key={budget.id} className="transaction-card rounded-lg border border-white/8 bg-surface/95 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold">{budget.category}</p>
                <p className="money-ltr mt-1 text-sm text-muted">{formatMoney(spent, settings)} / {formatMoney(budget.monthly_limit, settings)}</p>
              </div>
              <button type="button" onClick={() => planningStore.deleteBudget(budget.id)} className="chip-button rounded-lg p-2 text-muted hover:bg-white/8">
                <Trash2 size={17} />
              </button>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-lg bg-white/8">
              <div className={`progress-fill h-full rounded-lg ${percent >= 100 ? 'bg-expense' : 'bg-gradient-to-r from-highlight to-income'}`} style={{ width: `${Math.max(percent, 5)}%` }} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
