import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { useEffect } from 'react';
import { ToastProvider } from '../components/Toast.jsx';
import AppShell from '../components/AppShell.jsx';
import BottomNav from '../components/BottomNav.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import OfflineBanner from '../components/OfflineBanner.jsx';
import AuthModal from '../features/auth/AuthModal.jsx';
import { fetchSession, logoutSession } from '../features/auth/authApi.js';
import Home from '../features/home/Home.jsx';
import Outing from '../features/outing/Outing.jsx';
import Intro from '../features/intro/Intro.jsx';
import { getSettings, settingsStore } from '../store/settingsStore.js';
import { useI18n } from '../i18n/useI18n.js';

const Stats = lazy(() => import('../features/stats/Stats.jsx'));
const History = lazy(() => import('../features/history/History.jsx'));
const Account = lazy(() => import('../features/account/Account.jsx'));
const AIChat = lazy(() => import('../features/ai/AIChat.jsx'));
const SavingGoals = lazy(() => import('../features/goals/SavingGoals.jsx'));
const Budgets = lazy(() => import('../features/budgets/Budgets.jsx'));

const views = {
  home: Home,
  outing: Outing,
  stats: Stats,
  history: History,
  account: Account,
  ai: AIChat,
  goals: SavingGoals,
  budgets: Budgets
};

export default function App() {
  const [activeView, setActiveView] = useState('home');
  const [introDone, setIntroDone] = useState(() => localStorage.getItem('monyaro_has_seen_welcome') === 'true');
  const [authModalMode, setAuthModalMode] = useState(null);
  const [auth, setAuth] = useState({
    user: null,
    csrfToken: '',
    isLoading: true,
    isBusy: false
  });
  const settings = useSyncExternalStore(settingsStore.subscribe, getSettings, getSettings);
  const { t, lang } = useI18n();
  const View = views[activeView] || Home;

  useEffect(() => {
    refreshSession();
  }, []);

  async function refreshSession() {
    try {
      const session = await fetchSession();
      setAuth((state) => ({
        ...state,
        user: session.user,
        csrfToken: session.csrfToken,
        isLoading: false
      }));
      return session;
    } catch {
      setAuth((state) => ({
        ...state,
        user: null,
        csrfToken: '',
        isLoading: false
      }));
      return { user: null, csrfToken: '' };
    }
  }

  function finishIntro(language) {
    if (language) settingsStore.update({ language });
    localStorage.setItem('monyaro_has_seen_welcome', 'true');
    setIntroDone(true);
  }

  function startAuthFlow(mode, language) {
    finishIntro(language);
    setActiveView('account');
    setAuthModalMode(mode);
  }

  function handleAuthSuccess(session) {
    setAuth((state) => ({
      ...state,
      user: session.user,
      csrfToken: session.csrfToken,
      isLoading: false
    }));
    setAuthModalMode(null);
  }

  async function handleLogout() {
    if (auth.isBusy) return;
    setAuth((state) => ({ ...state, isBusy: true }));
    try {
      let csrfToken = auth.csrfToken;
      if (!csrfToken) {
        const session = await fetchSession();
        csrfToken = session.csrfToken || '';
      }
      await logoutSession(csrfToken);
      const nextSession = await fetchSession();
      setAuth((state) => ({
        ...state,
        user: nextSession.user,
        csrfToken: nextSession.csrfToken,
        isBusy: false,
        isLoading: false
      }));
    } catch (error) {
      setAuth((state) => ({ ...state, isBusy: false }));
      throw error;
    }
  }

  return (
    <ToastProvider>
      {!introDone ? (
        <AppShell showDesktopNav={false}>
          <Intro onContinue={finishIntro} onAuthAction={startAuthFlow} />
        </AppShell>
      ) : (
        <AppShell activeView={activeView} onNavigate={setActiveView}>
          <OfflineBanner />
          <InstallPrompt />
          <Suspense fallback={<div className="p-4 text-sm text-muted">{t('appName')}</div>}>
            <div key={activeView} className="page-motion">
              <View
                setActiveView={setActiveView}
                settings={settings}
                auth={auth}
                onOpenAuth={setAuthModalMode}
                onLogout={handleLogout}
                onAuthRefresh={refreshSession}
              />
            </div>
          </Suspense>
          <BottomNav activeView={activeView} onChange={setActiveView} />
        </AppShell>
      )}
      <AuthModal
        open={Boolean(authModalMode)}
        initialMode={authModalMode || 'login'}
        lang={lang}
        onClose={() => setAuthModalMode(null)}
        onAuthSuccess={handleAuthSuccess}
      />
    </ToastProvider>
  );
}
