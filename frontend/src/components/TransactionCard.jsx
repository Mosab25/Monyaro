import { ArrowDownLeft, ArrowUpRight, Car, Coffee, Gift, Receipt, ShoppingBag, Trash2, UsersRound, WalletCards } from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';
import { formatMoney } from '../utils/currency.js';
import { displayDate } from '../utils/dates.js';

export default function TransactionCard({ transaction, settings, onDelete }) {
  const { lang, t } = useI18n();
  const isIncome = transaction.type === 'deposit';
  const isGroup = transaction.source === 'group_outing';
  const Icon = isGroup ? UsersRound : categoryIcon(transaction.category, isIncome);
  const categoryKey = String(transaction.category || '').toLowerCase().replace(/\s+/g, '-');

  return (
    <article className="transaction-card flex items-center gap-3 rounded-lg p-3">
      <div data-category={categoryKey} className={`transaction-icon shrink-0 ${isGroup ? 'text-highlight' : isIncome ? 'text-income' : 'text-white'}`}>
        <Icon size={19} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="transaction-title truncate">{isGroup ? 'Group Outing' : transaction.category}</p>
          <p className={`amount-mono transaction-amount text-sm font-semibold ${isIncome ? 'text-income' : 'text-expense'}`}>
            {isIncome ? '+' : '-'}{formatMoney(transaction.amount, settings)}
          </p>
        </div>
        <div className="transaction-meta mt-1 flex items-center justify-between gap-2 text-xs text-muted">
          <p className="truncate">{transaction.note || (isGroup ? t('groupOuting') : transaction.source === 'outing' ? t('outing') : t('note'))}</p>
          <span>{displayDate(transaction.date, lang)}</span>
        </div>
      </div>
      {onDelete && (
        <button type="button" title={t('delete')} onClick={() => onDelete(transaction.id)} className="chip-button rounded-lg p-2 text-muted transition hover:bg-white/8 hover:text-white">
          <Trash2 size={17} />
        </button>
      )}
    </article>
  );
}

function categoryIcon(category, isIncome) {
  if (isIncome) return ArrowDownLeft;
  const key = String(category || '').toLowerCase();
  if (key.includes('food')) return Coffee;
  if (key.includes('transport')) return Car;
  if (key.includes('shopping')) return ShoppingBag;
  if (key.includes('bill')) return Receipt;
  if (key.includes('gift')) return Gift;
  if (key.includes('outing')) return WalletCards;
  return ArrowUpRight;
}
