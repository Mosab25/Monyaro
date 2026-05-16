import { formatMoney } from '../utils/currency.js';

export default function MetricCard({ label, value, settings, tone = 'default', money = true }) {
  const toneClass =
    tone === 'income' ? 'text-income' : tone === 'expense' ? 'text-expense' : tone === 'warning' ? 'text-warning' : 'text-white';

  return (
    <div className="metric-card rounded-lg p-3">
      <p className="label-sm text-muted">{label}</p>
      <p className={`amount-mono money-ltr mt-2 text-lg font-semibold ${toneClass}`}>{money ? formatMoney(value, settings) : value}</p>
    </div>
  );
}
