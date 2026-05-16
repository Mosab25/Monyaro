import { ArrowLeft, Share2, UserRound, UsersRound } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore } from 'react';
import AppHeader from '../../components/AppHeader.jsx';
import MetricCard from '../../components/MetricCard.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useI18n } from '../../i18n/useI18n.js';
import { getMoneySnapshot, moneyStore } from '../../store/moneyStore.js';
import { calculateSettlement, getPlanningSnapshot, planningStore } from '../../store/planningStore.js';
import { formatMoney } from '../../utils/currency.js';
import { sanitizeText, toAmount } from '../../utils/validation.js';

const quickAmounts = [100, 200, 500, 1000];
const detailCategories = ['Food', 'Transport', 'Fun', 'Mixed', 'Other'];

export default function Outing({ settings, setActiveView }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const { summary } = useSyncExternalStore(moneyStore.subscribe, getMoneySnapshot, getMoneySnapshot);
  const planning = useSyncExternalStore(planningStore.subscribe, getPlanningSnapshot, getPlanningSnapshot);
  const [mode, setMode] = useState(null);
  const copy = outingCopy(lang);

  if (!mode) {
    return (
      <div className="stagger monyaro-page space-y-4">
        <AppHeader title={t('goingOutToday')} subtitle={t('outing')} onSettings={() => setActiveView('account')} />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
          <section className="premium-card rounded-lg bg-gradient-to-br from-purple-black to-royal-purple p-4 shadow-glow">
            <p className="text-sm text-lavender-white/72">{t('outing')}</p>
            <h2 className="mt-2 text-2xl font-black text-lavender-white">{t('goingOutToday')}</h2>
          </section>
          <div className="space-y-4">
            <ModeCard icon={UserRound} title={copy.soloTitle} text={copy.soloText} onClick={() => setMode('solo')} />
            <ModeCard icon={UsersRound} title={t('groupOuting')} text={copy.groupText} badge={copy.newBadge} onClick={() => setMode('group')} />
          </div>
        </div>
      </div>
    );
  }

  return mode === 'solo' ? (
    <SoloOuting settings={settings} summary={summary} lang={lang} t={t} toast={toast} onBack={() => setMode(null)} />
  ) : (
    <GroupOuting settings={settings} planning={planning} lang={lang} t={t} toast={toast} onBack={() => setMode(null)} />
  );
}

function ModeCard({ icon: Icon, title, text, badge, onClick }) {
  return (
    <button type="button" onClick={onClick} className="outing-cta relative flex min-h-28 w-full items-center gap-4 overflow-hidden rounded-lg border border-white/10 bg-surface/90 p-4 text-start shadow-[0_18px_45px_rgba(0,0,0,0.2)]">
      <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white/8 text-highlight">
        <Icon size={25} />
      </span>
      <span className="relative z-10 min-w-0 flex-1">
        <span className="flex items-center gap-2 text-lg font-black">
          {title}
          {badge && <span className="rounded-full bg-income/15 px-2 py-0.5 text-[10px] text-income">{badge}</span>}
        </span>
        <span className="mt-1 block text-sm text-muted">{text}</span>
      </span>
    </button>
  );
}

function SoloOuting({ settings, summary, lang, t, toast, onBack }) {
  const [takenAmount, setTakenAmount] = useState('');
  const [returnedAmount, setReturnedAmount] = useState('');
  const [detailCategory, setDetailCategory] = useState('Food');
  const [note, setNote] = useState('');
  const copy = outingCopy(lang);
  const spent = Math.max(toAmount(takenAmount) - toAmount(returnedAmount), 0);
  const average = summary.outings.average;
  const insight = useMemo(() => {
    if (!spent || !average) return t('outingAverage');
    return spent > average ? copy.aboveAverage : copy.withinAverage;
  }, [average, copy.aboveAverage, copy.withinAverage, spent, t]);

  function saveOuting() {
    try {
      moneyStore.addOuting({ takenAmount, returnedAmount, detailCategory, note: sanitizeText(note) });
      toast.show(t('withdrawalSaved'), { label: t('undo'), onClick: () => moneyStore.undoLastAction() });
      setTakenAmount('');
      setReturnedAmount('');
      setNote('');
    } catch (error) {
      toast.show(error.message);
    }
  }

  return (
    <div className="stagger monyaro-page space-y-4">
      <HeaderWithBack title={copy.soloTitle} eyebrow={t('outing')} onBack={onBack} />
      <section className="premium-card rounded-lg bg-gradient-to-br from-info via-highlight to-highlight p-4 shadow-glow">
        <p className="text-sm text-white/75">{t('youSpent')}</p>
        <p key={spent} className="number-pulse money-ltr mt-2 text-4xl font-black tracking-normal">{formatMoney(spent, settings)}</p>
        <p className="mt-3 text-sm text-white/78">{insight}</p>
      </section>
      <div className="grid grid-cols-2 gap-2">
        <MetricCard label={t('outingAverage')} value={average} settings={settings} />
        <MetricCard label={t('outings')} value={summary.outings.total} settings={settings} tone="expense" />
      </div>
      <section className="metric-card space-y-4 rounded-lg border border-white/8 bg-surface/95 p-3">
        <MoneyInput label={t('takenAmount')} value={takenAmount} onChange={setTakenAmount} />
        <div className="grid grid-cols-4 gap-2">
          {quickAmounts.map((value) => <Chip key={value} active={false} onClick={() => setTakenAmount(String(value))}>{value}</Chip>)}
        </div>
        <MoneyInput label={t('returnedAmount')} value={returnedAmount} onChange={setReturnedAmount} />
        <div className="flex flex-wrap gap-2">
          {detailCategories.map((item) => <Chip key={item} active={detailCategory === item} onClick={() => setDetailCategory(item)}>{item}</Chip>)}
        </div>
        <input value={note} onChange={(event) => setNote(event.target.value)} className="input-premium h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" placeholder={t('note')} />
        <button type="button" onClick={saveOuting} className="primary-button min-h-12 w-full rounded-lg bg-highlight px-4 font-bold text-white shadow-glow">{t('save')}</button>
      </section>
    </div>
  );
}

function GroupOuting({ settings, planning, lang, t, toast, onBack }) {
  const copy = outingCopy(lang);
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [participants, setParticipants] = useState([{ name: lang === 'ar' ? 'أنا' : 'Me', paid: 0, category: 'Mixed' }]);
  const result = useMemo(() => calculateSettlement(participants), [participants]);
  const me = participants[0];
  const myNet = result.balances.find((item) => item.name === me.name)?.balance || 0;

  function addParticipant(value = name) {
    const clean = sanitizeText(value).slice(0, 40);
    if (!clean || participants.some((participant) => participant.name.toLowerCase() === clean.toLowerCase()) || participants.length >= 10) return;
    setParticipants((items) => [...items, { name: clean, paid: 0, category: 'Mixed' }]);
    setName('');
  }

  function updateParticipant(index, patch) {
    setParticipants((items) => items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function removeParticipant(index) {
    if (index === 0) return;
    setParticipants((items) => items.filter((_, i) => i !== index));
  }

  async function shareSettlement() {
    const text = settlementText(result, settings.currency);
    if (navigator.share) await navigator.share({ title: copy.shareTitle, text });
    else await navigator.clipboard.writeText(text);
    toast.show(copy.copied);
  }

  function saveGroupOuting() {
    if (participants.length < 2 || result.total <= 0) {
      toast.show(copy.needPeople);
      return;
    }
    planningStore.addGroupOuting({
      total_amount: result.total,
      my_share: result.share,
      i_paid: Number(me.paid || 0),
      net_amount: myNet,
      participants,
      expenses: participants.map((participant) => ({ name: participant.name, amount: Number(participant.paid || 0), category: participant.category })),
      settlement: result.settlement
    });
    const amount = myNet > 0 ? myNet : Math.abs(myNet || result.share);
    moneyStore.addTransaction({
      type: myNet > 0 ? 'deposit' : 'withdrawal',
      amount,
      category: myNet > 0 ? 'Group Outing - Lent' : 'Group Outing',
      note: `Group outing with ${participants.slice(1).map((participant) => participant.name).join(', ')}`,
      source: 'group_outing',
      metadata: { type: 'group_outing', participants: participants.map((participant) => participant.name), total_amount: result.total, my_share: result.share, i_paid: Number(me.paid || 0), net: myNet }
    });
    toast.show(t('saved'), { label: t('undo'), onClick: () => moneyStore.undoLastAction() });
    onBack();
  }

  return (
    <div className="stagger monyaro-page space-y-4">
      <HeaderWithBack title={t('groupOuting')} eyebrow={t('outing')} onBack={onBack} />

      {step === 1 && (
        <>
          <section className="metric-card space-y-3 rounded-lg border border-white/8 bg-surface/95 p-3">
            <p className="font-black">{t('participants')}</p>
            <div className="flex gap-2">
              <input value={name} onChange={(event) => setName(event.target.value)} className="input-premium h-12 min-w-0 flex-1 rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" placeholder="Ahmed" />
              <button type="button" onClick={() => addParticipant()} className="primary-button h-12 rounded-lg bg-highlight px-4 font-black text-white">+</button>
            </div>
            {planning.frequentFriends.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {planning.frequentFriends.slice(0, 5).map((friend) => <Chip key={friend.name} onClick={() => addParticipant(friend.name)}>{friend.name}</Chip>)}
              </div>
            )}
          </section>
          <ParticipantList participants={participants} removeParticipant={removeParticipant} />
          <button type="button" disabled={participants.length < 2} onClick={() => setStep(2)} className="primary-button min-h-12 w-full rounded-lg bg-highlight font-black text-white disabled:opacity-40">{copy.next}</button>
        </>
      )}

      {step === 2 && (
        <>
          <section className="premium-card rounded-lg bg-gradient-to-br from-highlight to-info p-4 shadow-glow">
            <p className="text-sm text-white/75">{t('whoPaidWhat')}</p>
            <p className="money-ltr mt-2 text-3xl font-black">{formatMoney(result.total, settings)}</p>
          </section>
          <section className="space-y-3">
            {participants.map((participant, index) => (
              <article key={participant.name} className="metric-card rounded-lg border border-white/8 bg-surface/95 p-3">
                <p className="font-black">{participant.name}</p>
                <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                  <input value={participant.paid || ''} onChange={(event) => updateParticipant(index, { paid: toAmount(event.target.value) })} inputMode="decimal" className="input-premium h-12 min-w-0 rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" placeholder={t('amount')} />
                  <select value={participant.category} onChange={(event) => updateParticipant(index, { category: event.target.value })} className="input-premium h-12 rounded-lg border border-white/10 bg-surface2 px-2 text-sm outline-none focus:border-highlight">
                    {detailCategories.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </div>
              </article>
            ))}
          </section>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setStep(1)} className="primary-button min-h-12 rounded-lg bg-white/8 font-black">{copy.back}</button>
            <button type="button" onClick={() => setStep(3)} className="primary-button min-h-12 rounded-lg bg-highlight font-black text-white">{copy.settlement}</button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <section className="grid grid-cols-3 gap-2">
            <MetricCard label={copy.total} value={result.total} settings={settings} />
            <MetricCard label={copy.share} value={result.share} settings={settings} />
            <MetricCard label="Net" value={myNet} settings={settings} tone={myNet >= 0 ? 'income' : 'expense'} />
          </section>
          <section className="space-y-2">
            {result.settlement.map((item) => (
              <article key={`${item.from}_${item.to}_${item.amount}`} className="transaction-card flex items-center justify-between rounded-lg border border-white/8 bg-surface/95 p-3">
                <span className="font-semibold">{item.from} {'->'} {item.to}</span>
                <span className="money-ltr text-highlight">{formatMoney(item.amount, settings)}</span>
              </article>
            ))}
            {!result.settlement.length && <p className="rounded-lg bg-surface/95 p-3 text-sm text-muted">{copy.balanced}</p>}
          </section>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => setStep(2)} className="primary-button min-h-12 rounded-lg bg-white/8 font-black">{copy.back}</button>
            <button type="button" onClick={shareSettlement} className="primary-button flex min-h-12 items-center justify-center gap-2 rounded-lg bg-white/8 font-black"><Share2 size={16} /> {copy.share}</button>
            <button type="button" onClick={saveGroupOuting} className="primary-button min-h-12 rounded-lg bg-highlight font-black text-white">{t('save')}</button>
          </div>
        </>
      )}
    </div>
  );
}

function HeaderWithBack({ title, eyebrow, onBack }) {
  return (
    <header className="flex items-center gap-3">
      <button type="button" onClick={onBack} className="chip-button flex h-10 w-10 items-center justify-center rounded-lg bg-white/8 text-white">
        <ArrowLeft size={18} />
      </button>
      <div>
        <p className="text-sm text-muted">{eyebrow}</p>
        <h1 className="text-2xl font-black tracking-normal">{title}</h1>
      </div>
    </header>
  );
}

function ParticipantList({ participants, removeParticipant }) {
  return (
    <section className="space-y-2">
      {participants.map((participant, index) => (
        <article key={participant.name} className="transaction-card flex items-center justify-between rounded-lg border border-white/8 bg-surface/95 p-3">
          <span className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-highlight/15 text-sm font-black text-highlight">{participant.name.slice(0, 1).toUpperCase()}</span>
            <span className="font-semibold">{participant.name}</span>
          </span>
          {index > 0 && <button type="button" onClick={() => removeParticipant(index)} className="chip-button rounded-lg bg-white/8 px-3 py-1 text-sm text-muted">Remove</button>}
        </article>
      ))}
    </section>
  );
}

function MoneyInput({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="text-sm text-muted">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} inputMode="decimal" className="input-premium mt-2 h-14 w-full rounded-lg border border-white/10 bg-surface2 px-4 text-2xl font-bold outline-none focus:border-highlight" placeholder="0" />
    </label>
  );
}

function Chip({ children, active, onClick }) {
  return (
    <button type="button" onClick={onClick} className={`chip-button min-h-10 rounded-lg px-3 text-sm ${active ? 'bg-highlight text-white shadow-glow' : 'bg-white/8 text-muted'}`}>
      {children}
    </button>
  );
}

function settlementText(result, currency) {
  const lines = ['Group Outing', `Total: ${result.total} ${currency}`, `Share: ${result.share} ${currency}`, '', 'Settlement:'];
  result.settlement.forEach((item) => lines.push(`${item.from} -> ${item.to}: ${item.amount} ${currency}`));
  return lines.join('\n');
}

function outingCopy(lang) {
  if (lang === 'ar') {
    return {
      soloTitle: 'خروجة فردية',
      soloText: 'تابع المبلغ الذي خرجت به وما تبقى معك',
      groupText: 'قسّم المصروفات مع الأصدقاء',
      newBadge: 'جديد',
      aboveAverage: 'هذه الخروجة أعلى من متوسطك المعتاد.',
      withinAverage: 'هذه الخروجة ضمن متوسطك المعتاد.',
      shareTitle: 'تسوية خروجة جماعية',
      copied: 'تم النسخ',
      needPeople: 'أضف شخصين على الأقل ومبلغ دفع واحد',
      next: 'التالي',
      back: 'رجوع',
      settlement: 'التسوية',
      total: 'الإجمالي',
      share: 'المشاركة',
      balanced: 'التسوية متوازنة تمامًا.'
    };
  }

  return {
    soloTitle: 'Solo Outing',
    soloText: 'Track what you took and returned with',
    groupText: 'Split expenses with friends',
    newBadge: 'New',
    aboveAverage: 'This is above your usual outing average.',
    withinAverage: 'Nice, this is within your usual average.',
    shareTitle: 'Group Outing Settlement',
    copied: 'Copied',
    needPeople: 'Add at least two people and one payment',
    next: 'Next',
    back: 'Back',
    settlement: 'Settlement',
    total: 'Total',
    share: 'Share',
    balanced: 'Balanced perfectly.'
  };
}
