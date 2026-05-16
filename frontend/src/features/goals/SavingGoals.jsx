import { Plus, Trash2 } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { useI18n } from '../../i18n/useI18n.js';
import { getPlanningSnapshot, planningStore } from '../../store/planningStore.js';
import { formatMoney } from '../../utils/currency.js';

export default function SavingGoals({ settings }) {
  const { t } = useI18n();
  const { goals } = useSyncExternalStore(planningStore.subscribe, getPlanningSnapshot, getPlanningSnapshot);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');

  function saveGoal() {
    if (!title.trim() || Number(target) <= 0) return;
    planningStore.addGoal({ title, target_amount: Number(target), current_amount: 0 });
    setTitle('');
    setTarget('');
  }

  return (
    <div className="stagger space-y-4">
      <header>
        <p className="text-sm text-muted">{t('goals')}</p>
        <h1 className="text-2xl font-black tracking-normal">{t('savingGoals')}</h1>
      </header>

      <section className="metric-card space-y-3 rounded-lg border border-white/8 bg-surface/95 p-3">
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="input-premium h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" placeholder="Emergency fund" />
        <input value={target} onChange={(event) => setTarget(event.target.value)} inputMode="decimal" className="input-premium h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" placeholder={t('amount')} />
        <button type="button" onClick={saveGoal} className="primary-button flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-highlight font-black text-white shadow-glow">
          <Plus size={18} />
          {t('saveGoal')}
        </button>
      </section>

      {goals.map((goal) => {
        const percent = goal.target_amount ? Math.min((goal.current_amount / goal.target_amount) * 100, 100) : 0;
        return (
          <article key={goal.id} className="transaction-card rounded-lg border border-white/8 bg-surface/95 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold">{goal.title}</p>
                <p className="money-ltr mt-1 text-sm text-muted">{formatMoney(goal.current_amount, settings)} / {formatMoney(goal.target_amount, settings)}</p>
              </div>
              <button type="button" onClick={() => planningStore.deleteGoal(goal.id)} className="chip-button rounded-lg p-2 text-muted hover:bg-white/8">
                <Trash2 size={17} />
              </button>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-lg bg-white/8">
              <div className="progress-fill h-full rounded-lg bg-gradient-to-r from-income to-highlight" style={{ width: `${Math.max(percent, 5)}%` }} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
