import { useMemo, useState, useSyncExternalStore } from 'react';
import AppHeader from '../../components/AppHeader.jsx';
import TransactionCard from '../../components/TransactionCard.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useI18n } from '../../i18n/useI18n.js';
import { getMoneySnapshot, moneyStore } from '../../store/moneyStore.js';
import { formatMoney } from '../../utils/currency.js';
import { isSameDay, isSameMonth, isThisWeek } from '../../utils/dates.js';

const typeFilters = ['All', 'Income', 'Expense', 'Outing'];
const dateFilters = ['All', 'Today', 'Week', 'Month', 'Custom'];

export default function History({ settings, setActiveView }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const { transactions } = useSyncExternalStore(moneyStore.subscribe, getMoneySnapshot, getMoneySnapshot);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [visibleCount, setVisibleCount] = useState(20);
  const categories = useMemo(() => ['All', ...Array.from(new Set(transactions.map((tx) => tx.category)))], [transactions]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesSearch = !query || tx.category.toLowerCase().includes(query) || tx.note.toLowerCase().includes(query);
      const matchesType =
        typeFilter === 'All' ||
        (typeFilter === 'Income' && tx.type === 'deposit') ||
        (typeFilter === 'Expense' && tx.type === 'withdrawal') ||
        (typeFilter === 'Outing' && (tx.source === 'outing' || tx.source === 'group_outing'));
      const matchesCategory = categoryFilter === 'All' || tx.category === categoryFilter;
      const matchesDate =
        dateFilter === 'All' ||
        (dateFilter === 'Today' && isSameDay(tx.date)) ||
        (dateFilter === 'Week' && isThisWeek(tx.date)) ||
        (dateFilter === 'Month' && isSameMonth(tx.date)) ||
        (dateFilter === 'Custom' && (!customFrom || tx.date >= customFrom) && (!customTo || tx.date <= customTo));
      return matchesSearch && matchesType && matchesCategory && matchesDate;
    });
  }, [categoryFilter, customFrom, customTo, dateFilter, search, transactions, typeFilter]);

  const visibleTransactions = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const grouped = useMemo(() => buildDateGroups(visibleTransactions, lang), [lang, visibleTransactions]);

  function deleteTransaction(id) {
    moneyStore.deleteTransaction(id);
    toast.show(t('delete'), {
      label: t('undo'),
      onClick: () => moneyStore.undoLastAction()
    });
  }

  return (
    <div className="stagger monyaro-page space-y-4">
      <AppHeader title={t('history')} subtitle={t('search')} onSettings={() => setActiveView('account')} />

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
        <section className="space-y-3 rounded-lg border border-white/8 bg-surface/80 p-3">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('search')} className="input-premium h-12 w-full rounded-lg border border-white/10 bg-surface/95 px-3 outline-none focus:border-highlight" />

          <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
            {typeFilters.map((item) => (
              <button key={item} type="button" onClick={() => setTypeFilter(item)} className={`chip-button min-h-10 shrink-0 rounded-lg px-3 text-sm ${typeFilter === item ? 'bg-highlight text-white shadow-glow' : 'bg-surface text-muted'}`}>
                {item}
              </button>
            ))}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
            {dateFilters.map((item) => (
              <button key={item} type="button" onClick={() => setDateFilter(item)} className={`chip-button min-h-10 shrink-0 rounded-lg px-3 text-sm ${dateFilter === item ? 'bg-highlight/20 text-highlight shadow-[0_10px_26px_rgba(219,31,255,0.12)]' : 'bg-surface text-muted'}`}>
                {item}
              </button>
            ))}
          </div>

          {dateFilter === 'Custom' && (
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} className="input-premium h-11 rounded-lg border border-white/10 bg-surface px-3 text-sm outline-none focus:border-highlight" />
              <input type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} className="input-premium h-11 rounded-lg border border-white/10 bg-surface px-3 text-sm outline-none focus:border-highlight" />
            </div>
          )}

          <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
            {categories.map((item) => (
              <button key={item} type="button" onClick={() => setCategoryFilter(item)} className={`chip-button min-h-10 shrink-0 rounded-lg px-3 text-sm ${categoryFilter === item ? 'bg-income/15 text-income shadow-[0_10px_26px_rgba(219,31,255,0.1)]' : 'bg-surface text-muted'}`}>
                {item}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          {!grouped.length && <p className="metric-card rounded-lg border border-white/8 bg-surface/95 p-4 text-sm text-muted">{t('emptyHistory')}</p>}

          {grouped.map((group) => (
            <section key={group.key} className="space-y-2 rounded-lg border border-white/8 bg-black/20 p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">{group.label}</h3>
                <span className="text-xs text-muted">{group.items.length}</span>
              </div>

              <div className="space-y-2 lg:hidden">
                {group.items.map((transaction) => (
                  <TransactionCard key={transaction.id} transaction={transaction} settings={settings} onDelete={deleteTransaction} />
                ))}
              </div>

              <div className="hidden lg:block">
                <div className="grid grid-cols-[minmax(0,1.2fr)_100px_170px_150px_130px_48px] items-center gap-2 px-3 pb-2 text-xs font-semibold text-white/65">
                  <span>{lang === 'ar' ? 'الوصف' : 'Description'}</span>
                  <span>{lang === 'ar' ? 'النوع' : 'Type'}</span>
                  <span>{lang === 'ar' ? 'الفئة' : 'Category'}</span>
                  <span>{lang === 'ar' ? 'المصدر' : 'Source'}</span>
                  <span className="text-end">{lang === 'ar' ? 'المبلغ' : 'Amount'}</span>
                  <span />
                </div>
                <div className="space-y-2">
                  {group.items.map((transaction) => (
                    <HistoryDesktopRow key={transaction.id} transaction={transaction} settings={settings} onDelete={deleteTransaction} lang={lang} />
                  ))}
                </div>
              </div>
            </section>
          ))}
        </section>
      </div>

      {filtered.length > visibleCount && (
        <button type="button" onClick={() => setVisibleCount((count) => count + 20)} className="primary-button min-h-12 w-full rounded-lg bg-white/8 font-semibold text-white">
          {lang === 'ar' ? 'تحميل المزيد' : 'Load more'}
        </button>
      )}
    </div>
  );
}

function HistoryDesktopRow({ transaction, settings, onDelete, lang }) {
  const typeLabel = transaction.type === 'deposit' ? (lang === 'ar' ? 'دخل' : 'Income') : (lang === 'ar' ? 'مصروف' : 'Expense');
  const sourceLabel =
    transaction.source === 'group_outing'
      ? (lang === 'ar' ? 'خروجة جماعية' : 'Group Outing')
      : transaction.source === 'outing'
        ? (lang === 'ar' ? 'خروجاتك' : 'Outing')
        : (lang === 'ar' ? 'عادي' : 'Regular');
  const isIncome = transaction.type === 'deposit';

  return (
    <article className="grid grid-cols-[minmax(0,1.2fr)_100px_170px_150px_130px_48px] items-center gap-2 rounded-lg border border-white/8 bg-surface/80 px-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">{transaction.note || (lang === 'ar' ? 'بدون ملاحظة' : 'No note')}</p>
        <p className="truncate text-xs text-muted">{transaction.date}</p>
      </div>
      <p className={`text-xs font-semibold ${isIncome ? 'text-income' : 'text-expense'}`}>{typeLabel}</p>
      <p className="truncate text-xs text-white/80">{transaction.category}</p>
      <p className="truncate text-xs text-muted">{sourceLabel}</p>
      <p className={`amount-mono money-ltr text-end text-sm font-black ${isIncome ? 'text-income' : 'text-expense'}`}>{formatMoney(transaction.amount, settings)}</p>
      <button type="button" onClick={() => onDelete(transaction.id)} className="danger-button rounded-lg px-2 py-1 text-xs">
        {lang === 'ar' ? 'حذف' : 'Del'}
      </button>
    </article>
  );
}

function buildDateGroups(items, lang) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayIso = yesterday.toISOString().slice(0, 10);

  const groups = {
    today: [],
    yesterday: [],
    week: [],
    older: []
  };

  for (const item of items) {
    if (item.date === today) groups.today.push(item);
    else if (item.date === yesterdayIso) groups.yesterday.push(item);
    else if (isThisWeek(item.date, now)) groups.week.push(item);
    else groups.older.push(item);
  }

  const labels = lang === 'ar'
    ? { today: 'اليوم', yesterday: 'أمس', week: 'هذا الأسبوع', older: 'أقدم' }
    : { today: 'Today', yesterday: 'Yesterday', week: 'This week', older: 'Older' };

  return Object.entries(groups)
    .map(([key, value]) => ({ key, label: labels[key], items: value }))
    .filter((group) => group.items.length > 0)
    .map((group) => ({
      ...group,
      items: group.items.sort((a, b) => (a.date < b.date ? 1 : -1))
    }));
}
