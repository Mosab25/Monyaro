import { formatMoney } from '../utils/currency.js';

export default function CategoryBar({ item, max, settings }) {
  const width = max ? Math.max((item.amount / max) * 100, 7) : 0;

  return (
    <div className="stat-bar space-y-2">
      <div className="stat-bar-header flex items-center justify-between gap-3">
        <span className="stat-bar-label truncate text-sm font-medium text-white/90">{item.category}</span>
        <span className="amount-mono stat-bar-amount shrink-0 text-xs font-semibold text-white/70">{formatMoney(item.amount, settings)}</span>
      </div>
      <div className="stat-bar-track">
        <div className="stat-bar-fill" data-category={String(item.category || '').toLowerCase()} style={{ width: `${width}%` }} />
      </div>
      <span className="caption">{Math.round(width)}% of top category</span>
    </div>
  );
}
