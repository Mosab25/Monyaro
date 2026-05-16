import { X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n/useI18n.js';
import { moneyStore } from '../store/moneyStore.js';
import { todayISO } from '../utils/dates.js';
import { sanitizeText, toAmount } from '../utils/validation.js';
import { useToast } from './Toast.jsx';

const quickAmounts = [50, 100, 200, 500];
const categories = {
  deposit: ['Salary', 'Freelance', 'Gift', 'Bonus', 'Other'],
  withdrawal: ['Food', 'Transport', 'Outing', 'Bills', 'Shopping', 'Fun', 'Emergency', 'Other']
};

export default function BottomSheet({ open, mode, balance, onClose }) {
  const { t } = useI18n();
  const toast = useToast();
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Other');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayISO());
  const type = mode === 'add' ? 'deposit' : 'withdrawal';
  const options = useMemo(() => categories[type], [type]);

  useEffect(() => {
    if (!open) return;
    setAmount('');
    setCategory(type === 'deposit' ? 'Salary' : 'Food');
    setNote('');
    setDate(todayISO());
  }, [open, type]);

  useEffect(() => {
    const root = document.documentElement;
    if (open) root.classList.add('sheet-open');
    else root.classList.remove('sheet-open');
    return () => root.classList.remove('sheet-open');
  }, [open]);

  if (!open) return null;

  function saveTransaction() {
    try {
      const numericAmount = toAmount(amount);
      if (type === 'withdrawal' && numericAmount > balance) {
        const confirmed = window.confirm('This spend is higher than your balance. Continue?');
        if (!confirmed) return;
      }
      moneyStore.addTransaction({ type, amount: numericAmount, category, note: sanitizeText(note), date, source: 'manual' });
      toast.show(type === 'deposit' ? t('depositSaved') : t('withdrawalSaved'), {
        label: t('undo'),
        onClick: () => moneyStore.undoLastAction()
      });
      onClose();
    } catch (error) {
      toast.show(error.message);
    }
  }

  return (
    <div
      className="sheet-backdrop fixed inset-0 z-[70] flex items-end bg-black/60 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="sheet-panel w-full rounded-t-lg border border-white/10 bg-soft/95 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-xl">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{type === 'deposit' ? t('addMoney') : t('spend')}</h2>
          <button type="button" title="Close" onClick={onClose} className="chip-button rounded-lg p-2 text-muted hover:bg-white/8 hover:text-white">
            <X size={20} />
          </button>
        </header>

        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="text-sm text-muted">{t('amount')}</span>
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              className="input-premium mt-2 h-14 w-full rounded-lg border border-white/10 bg-surface2 px-4 text-2xl font-bold outline-none focus:border-highlight"
              placeholder="0"
            />
          </label>

          <div className="grid grid-cols-4 gap-2">
            {quickAmounts.map((value) => (
              <button key={value} type="button" onClick={() => setAmount(String(value))} className="chip-button min-h-12 rounded-lg bg-white/8 text-sm font-semibold">
                {value}
              </button>
            ))}
          </div>

          <div>
            <span className="text-sm text-muted">{t('category')}</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {options.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`chip-button min-h-10 rounded-lg px-3 text-sm ${category === item ? 'bg-highlight text-white shadow-glow' : 'bg-white/8 text-muted'}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-sm text-muted">{t('note')}</span>
            <input value={note} onChange={(event) => setNote(event.target.value)} className="input-premium mt-2 h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" />
          </label>

          <label className="block">
            <span className="text-sm text-muted">{t('date')}</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="input-premium mt-2 h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" />
          </label>

          <button type="button" onClick={saveTransaction} className="primary-button min-h-12 w-full rounded-lg bg-highlight px-4 font-bold text-white shadow-glow">
            {t('save')}
          </button>
        </div>
      </section>
    </div>
  );
}
