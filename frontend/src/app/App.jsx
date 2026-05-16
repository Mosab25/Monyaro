import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { ToastProvider } from '../components/Toast.jsx';
import AppShell from '../components/AppShell.jsx';
import BottomNav from '../components/BottomNav.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import OfflineBanner from '../components/OfflineBanner.jsx';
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
  const settings = useSyncExternalStore(settingsStore.subscribe, getSettings, getSettings);
  const { t } = useI18n();
  const View = views[activeView] || Home;

  function finishIntro(language) {
    if (language) settingsStore.update({ language });
    localStorage.setItem('monyaro_has_seen_welcome', 'true');
    setIntroDone(true);
  }

  return (
    <ToastProvider>
      {!introDone ? (
        <AppShell showDesktopNav={false}>
          <Intro onContinue={finishIntro} />
        </AppShell>
      ) : (
        <AppShell activeView={activeView} onNavigate={setActiveView}>
          <OfflineBanner />
          <InstallPrompt />
          <Suspense fallback={<div className="p-4 text-sm text-muted">{t('appName')}</div>}>
            <div key={activeView} className="page-motion">
              <View setActiveView={setActiveView} settings={settings} />
            </div>
          </Suspense>
          <BottomNav activeView={activeView} onChange={setActiveView} />
        </AppShell>
      )}
    </ToastProvider>
  );
}
