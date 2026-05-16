import { Eye, EyeOff, Shield } from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';
import { formatMoney } from '../utils/currency.js';

function moneyParts(amount, settings) {
  if (settings.privateMode) return { currency: settings.currency || 'EGP', amount: '****' };
  const formatted = formatMoney(amount, settings).replace(/\u00A0/g, ' ');
  const [currency, ...rest] = formatted.split(' ');
  return { currency: currency || settings.currency || 'EGP', amount: rest.join(' ') || formatted };
}

export default function WalletCard({ summary, settings }) {
  const { t } = useI18n();
  const limit = Number(settings.dailyLimit || 0);
  const remaining = limit ? Math.max(limit - summary.todayExpense, 0) : 0;
  const usedPercent = limit ? Math.min((summary.todayExpense / limit) * 100, 100) : 0;
  const belowSafeBalance = Number(settings.safeBalance || 0) > 0 && summary.balance < Number(settings.safeBalance || 0);
  const balance = moneyParts(summary.balance, settings);

  return (
    <section className="wallet-card">
      <div className="wallet-content">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="wallet-label label-md">{t('balance')}</p>
            <div key={summary.balance} className="number-pulse money-ltr mt-3 flex items-baseline gap-2">
              <span className="currency-symbol">{balance.currency}</span>
              <span className="balance-amount">{balance.amount}</span>
            </div>
          </div>
          <span className="chip-button flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-white/85">
            {settings.privateMode ? <EyeOff size={14} /> : <Eye size={14} />}
            {t('guestMode')}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-[1fr_auto_1fr] gap-3">
          <div className="wallet-stat-panel rounded-lg p-3">
            <p className="stat-label label-sm">{t('income')}</p>
            <p className="amount-mono mt-1 text-sm font-bold text-income">+{formatMoney(summary.monthIncome, settings)}</p>
          </div>
          <div className="h-full w-px bg-white/10" />
          <div className="wallet-stat-panel rounded-lg p-3">
            <p className="stat-label label-sm">{t('expenses')}</p>
            <p className="amount-mono mt-1 text-sm font-bold text-expense">-{formatMoney(summary.monthExpense, settings)}</p>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-black/18 p-3">
          <div className="flex items-center justify-between gap-3 text-xs text-white/70">
            <span>{t('dailyLimit')}</span>
            <span className="money-ltr">{Math.round(usedPercent)}%</span>
          </div>
          <div className="stat-bar-track mt-2">
            <div className={`stat-bar-fill ${usedPercent >= 100 ? 'bg-expense' : ''}`} style={{ width: `${Math.max(usedPercent, limit ? 5 : 0)}%` }} />
          </div>
          <p className="caption mt-2">{limit ? `${formatMoney(remaining, settings)} remaining today` : 'Set a daily limit from Account'}</p>
        </div>

        {belowSafeBalance && (
          <p className="mt-3 flex items-center gap-2 rounded-lg bg-warning/18 px-3 py-2 text-xs font-semibold text-warning">
            <Shield size={14} />
            Balance is below your safe balance.
          </p>
        )}
      </div>
    </section>
  );
}
