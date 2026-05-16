import { Settings } from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';
import MonyaroLogoMark from './MonyaroLogoMark.jsx';

export default function AppHeader({ title, subtitle, onSettings }) {
  const { lang } = useI18n();
  const defaultTitle = lang === 'ar' ? 'مرحباً يا مصعب' : 'Welcome back, Mosab';
  const defaultSubtitle = lang === 'ar' ? 'أموالك منظمة بشكل أوضح اليوم.' : 'Your money, beautifully organized.';

  return (
    <header className="app-header flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <MonyaroLogoMark size="md" />
        <div className="min-w-0">
          <h1 className="truncate text-lg font-black leading-tight text-lavender-white">{title || defaultTitle}</h1>
          <p className="mt-1 truncate text-xs font-medium text-soft-lavender/72">{subtitle || defaultSubtitle}</p>
        </div>
      </div>
      <button type="button" title="Settings" onClick={onSettings} className="icon-button">
        <Settings size={19} />
      </button>
    </header>
  );
}
