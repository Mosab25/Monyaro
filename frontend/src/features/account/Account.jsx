import { Brain, Download, Gauge, Target, Trash2 } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import AppHeader from '../../components/AppHeader.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useI18n } from '../../i18n/useI18n.js';
import { getMoneySnapshot, moneyStore } from '../../store/moneyStore.js';
import { clearAppCaches, clearOfflineQueue } from '../../store/offlineQueue.js';
import { settingsStore } from '../../store/settingsStore.js';

export default function Account({ settings, setActiveView }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const { transactions } = useSyncExternalStore(moneyStore.subscribe, getMoneySnapshot, getMoneySnapshot);

  function exportCsv() {
    const header = ['id', 'type', 'amount', 'category', 'note', 'date', 'source'];
    const rows = transactions.map((tx) => header.map((key) => `"${String(tx[key] ?? '').replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'monyaro-transactions.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  function clearData() {
    const confirmed = window.confirm('Clear all guest transactions?');
    if (!confirmed) return;
    moneyStore.clear();
    toast.show(t('clearGuestData'));
  }

  async function clearCacheAndQueue() {
    await clearAppCaches();
    await clearOfflineQueue();
    toast.show('App cache cleared');
  }

  async function continueWithGoogle() {
    try {
      const response = await fetch('/api/auth/google-start.php', {
        method: 'GET',
        credentials: 'include',
        redirect: 'manual'
      });
      if (response.status === 501) {
        toast.show(lang === 'ar' ? 'إعدادات Google OAuth غير مكتملة في الخادم.' : 'Google OAuth backend setup is incomplete.');
        return;
      }
    } catch {
      // If probing fails, still try direct redirect.
    }
    window.location.href = '/api/auth/google-start.php';
  }

  return (
    <div className="stagger monyaro-page space-y-4">
      <AppHeader title={t('account')} subtitle={t('settings')} onSettings={() => setActiveView('account')} />

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <section className="metric-card rounded-lg border border-white/8 bg-surface/95 p-3">
          <p className="font-semibold">{t('profile')}</p>
          <p className="mt-1 text-sm text-muted">{t('guestMode')}</p>
          <button type="button" onClick={continueWithGoogle} className="primary-button mt-3 min-h-12 w-full rounded-lg border border-white/10 bg-white/8 font-semibold text-white">
            {t('continueWithGoogle')}
          </button>
        </section>

        <section className="metric-card space-y-3 rounded-lg border border-white/8 bg-surface/95 p-3">
          <p className="font-semibold">{t('language')}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => settingsStore.update({ language: 'en' })} className={`chip-button min-h-12 rounded-lg ${settings.language === 'en' ? 'bg-highlight text-white shadow-glow' : 'bg-white/8 text-muted'}`}>
              English
            </button>
            <button type="button" onClick={() => settingsStore.update({ language: 'ar' })} className={`chip-button min-h-12 rounded-lg ${settings.language === 'ar' ? 'bg-highlight text-white shadow-glow' : 'bg-white/8 text-muted'}`}>
              العربية
            </button>
          </div>
        </section>

        <section className="metric-card space-y-3 rounded-lg border border-white/8 bg-surface/95 p-3">
          <p className="font-semibold">{t('privateMode')}</p>
          <label className="flex min-h-12 items-center justify-between rounded-lg bg-white/8 px-3">
            <span className="text-sm text-muted">{t('privateMode')}</span>
            <input type="checkbox" checked={settings.privateMode} onChange={(event) => settingsStore.update({ privateMode: event.target.checked })} />
          </label>
        </section>

        <section className="metric-card space-y-3 rounded-lg border border-white/8 bg-surface/95 p-3">
          <p className="font-semibold">{t('moneySettings')}</p>
          <NumberSetting label={t('dailyLimit')} value={settings.dailyLimit} onChange={(dailyLimit) => settingsStore.update({ dailyLimit })} />
          <NumberSetting label={t('safeBalance')} value={settings.safeBalance} onChange={(safeBalance) => settingsStore.update({ safeBalance })} />
          <label className="block">
            <span className="text-sm text-muted">{t('currency')}</span>
            <select value={settings.currency} onChange={(event) => settingsStore.update({ currency: event.target.value })} className="input-premium mt-2 h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight">
              <option value="EGP">EGP</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </label>
        </section>

        <section className="grid grid-cols-2 gap-2">
          <button type="button" onClick={exportCsv} className="primary-button flex min-h-12 items-center justify-center gap-2 rounded-lg bg-white/8 font-semibold">
            <Download size={18} />
            {t('exportCsv')}
          </button>
          <button type="button" onClick={clearData} className="danger-button flex min-h-12 items-center justify-center gap-2 rounded-lg font-semibold">
            <Trash2 size={18} />
            {t('clearGuestData')}
          </button>
        </section>

        <button type="button" onClick={clearCacheAndQueue} className="danger-button min-h-12 w-full rounded-lg font-semibold">
          Clear cache & offline queue
        </button>
      </div>

      <section className="grid grid-cols-3 gap-2">
        <SettingsShortcut label={t('askAI')} icon={Brain} onClick={() => setActiveView('ai')} />
        <SettingsShortcut label={t('goals')} icon={Target} onClick={() => setActiveView('goals')} />
        <SettingsShortcut label={t('viewBudgets')} icon={Gauge} onClick={() => setActiveView('budgets')} />
      </section>

      <p className="metric-card rounded-lg border border-white/8 bg-surface/95 p-3 text-sm text-muted">Monyaro v0.1.0</p>
    </div>
  );
}

function SettingsShortcut({ label, icon: Icon, onClick }) {
  return (
    <button type="button" onClick={onClick} className="action-button flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg border border-white/8 bg-white/6 px-2 text-xs font-semibold text-white">
      <Icon size={17} className="text-highlight" />
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}

function NumberSetting({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="text-sm text-muted">{label}</span>
      <input type="number" min="0" value={value} onChange={(event) => onChange(Number(event.target.value || 0))} className="input-premium mt-2 h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight" />
    </label>
  );
}
