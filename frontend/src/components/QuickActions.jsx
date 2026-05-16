import { ArrowDownLeft, ArrowUpRight, WalletCards } from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';

export default function QuickActions({ onAdd, onSpend, onOuting }) {
  const { t } = useI18n();
  const actions = [
    { label: t('addMoney'), icon: ArrowDownLeft, onClick: onAdd, className: 'border-income/25 bg-income/15 text-income shadow-[0_12px_32px_rgba(219,31,255,0.12)]' },
    { label: t('spend'), icon: ArrowUpRight, onClick: onSpend, className: 'border-expense/25 bg-expense/15 text-expense shadow-[0_12px_32px_rgba(219,31,255,0.12)]' },
    { label: t('outing'), icon: WalletCards, onClick: onOuting, className: 'border-info/25 bg-info/15 text-highlight shadow-[0_12px_32px_rgba(112,48,239,0.12)]' }
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className={`action-button flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg border px-2 text-xs font-semibold ${action.className}`}
          >
            <Icon className="relative z-10" size={20} />
            <span className="relative z-10 max-w-full truncate">{action.label}</span>
          </button>
        );
      })}
    </div>
  );
}
