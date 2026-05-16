import { Brain, Download, Gauge, LogIn, LogOut, Target, Trash2, UploadCloud, UserPlus } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import AppHeader from '../../components/AppHeader.jsx';
import { useToast } from '../../components/Toast.jsx';
import { importGuestTransactions } from '../auth/authApi.js';
import { useI18n } from '../../i18n/useI18n.js';
import { getMoneySnapshot, moneyStore } from '../../store/moneyStore.js';
import { clearAppCaches, clearOfflineQueue } from '../../store/offlineQueue.js';
import { settingsStore } from '../../store/settingsStore.js';

export default function Account({ settings, setActiveView, auth, onOpenAuth, onLogout, onAuthRefresh }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const { transactions } = useSyncExternalStore(moneyStore.subscribe, getMoneySnapshot, getMoneySnapshot);
  const isLoggedIn = Boolean(auth?.user?.id);
  const copy = getAuthCopy(lang);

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
    const confirmed = window.confirm(copy.clearConfirm);
    if (!confirmed) return;
    moneyStore.clear();
    toast.show(t('clearGuestData'));
  }

  async function clearCacheAndQueue() {
    await clearAppCaches();
    await clearOfflineQueue();
    toast.show(copy.cacheCleared);
  }

  async function importGuestData() {
    if (!isLoggedIn) return;
    if (!transactions.length) {
      toast.show(copy.noGuestData);
      return;
    }

    try {
      const session = await onAuthRefresh?.();
      const csrfToken = session?.csrfToken || auth?.csrfToken || '';
      if (!csrfToken) {
        throw new Error(copy.sessionExpired);
      }
      const result = await importGuestTransactions({ csrfToken, transactions });
      toast.show(copy.importSuccess(result.importedCount));
    } catch (error) {
      toast.show(error?.message || copy.importFailed);
    }
  }

  async function handleLogout() {
    try {
      await onLogout?.();
      toast.show(copy.loggedOut);
    } catch (error) {
      toast.show(error?.message || copy.logoutFailed);
    }
  }

  return (
    <div className="stagger monyaro-page space-y-4">
      <AppHeader title={t('account')} subtitle={t('settings')} onSettings={() => setActiveView('account')} />

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <section className="metric-card rounded-lg border border-white/8 bg-surface/95 p-3">
          <p className="font-semibold">{t('profile')}</p>

          {isLoggedIn ? (
            <>
              <p className="mt-2 text-base font-bold text-white">{auth.user.name}</p>
              <p className="text-sm text-muted">{auth.user.email}</p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={importGuestData}
                  className="chip-button flex min-h-12 items-center justify-center gap-2 rounded-lg font-semibold"
                >
                  <UploadCloud size={17} />
                  {copy.importGuest}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={auth?.isBusy}
                  className="danger-button flex min-h-12 items-center justify-center gap-2 rounded-lg font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut size={17} />
                  {copy.logout}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted">{copy.guestMode}</p>
              <p className="mt-1 text-xs text-white/60">{copy.guestNote}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => onOpenAuth?.('register')} className="primary-button flex min-h-12 items-center justify-center gap-2 rounded-lg font-semibold text-white">
                  <UserPlus size={17} />
                  {copy.createAccount}
                </button>
                <button type="button" onClick={() => onOpenAuth?.('login')} className="chip-button flex min-h-12 items-center justify-center gap-2 rounded-lg font-semibold text-white">
                  <LogIn size={17} />
                  {copy.login}
                </button>
              </div>
            </>
          )}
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
          {copy.clearCache}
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

function getAuthCopy(lang) {
  if (lang === 'ar') {
    return {
      createAccount: 'اعمل حساب',
      login: 'سجّل دخول',
      logout: 'تسجيل الخروج',
      importGuest: 'استيراد بيانات الضيف',
      guestMode: 'وضع الضيف',
      guestNote: 'يمكنك إنشاء حساب أو تسجيل الدخول لحفظ بياناتك على الخادم.',
      noGuestData: 'لا توجد بيانات ضيف للاستيراد.',
      importFailed: 'تعذر استيراد بيانات الضيف الآن.',
      importSuccess: (count) => `تم استيراد ${count} معاملة.`,
      clearConfirm: 'هل تريد مسح كل معاملات الضيف؟',
      cacheCleared: 'تم مسح الكاش وقائمة الانتظار.',
      clearCache: 'مسح الكاش وقائمة الانتظار',
      sessionExpired: 'انتهت الجلسة. من فضلك سجل الدخول مرة أخرى.',
      loggedOut: 'تم تسجيل الخروج.',
      logoutFailed: 'تعذر تسجيل الخروج الآن.'
    };
  }

  return {
    createAccount: 'Create account',
    login: 'Log in',
    logout: 'Log out',
    importGuest: 'Import guest data',
    guestMode: 'Guest Mode',
    guestNote: 'Create an account or log in to save your data on the server.',
    noGuestData: 'No guest data to import.',
    importFailed: 'Unable to import guest data right now.',
    importSuccess: (count) => `Imported ${count} transactions.`,
    clearConfirm: 'Clear all guest transactions?',
    cacheCleared: 'App cache and queue were cleared.',
    clearCache: 'Clear cache & offline queue',
    sessionExpired: 'Your session expired. Please log in again.',
    loggedOut: 'Logged out successfully.',
    logoutFailed: 'Unable to log out right now.'
  };
}
