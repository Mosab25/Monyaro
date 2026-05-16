import { useI18n } from '../i18n/useI18n.js';
import { navigationItems } from '../app/navigation.js';
import MonyaroLogoMark from './MonyaroLogoMark.jsx';

export default function DesktopSidebar({ activeView, onNavigate }) {
  const { t, lang } = useI18n();
  const items = navigationItems.filter((item) => item.desktop);
  const isArabic = lang === 'ar';

  return (
    <aside className={`desktop-sidebar hidden lg:flex lg:h-dvh lg:flex-col lg:gap-6 lg:border-r lg:border-white/10 lg:bg-[#000000]/88 lg:px-4 lg:py-5 lg:backdrop-blur-xl ${isArabic ? 'text-right' : 'text-left'}`}>
      <div className={`flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 ${isArabic ? 'flex-row-reverse' : ''}`}>
        <MonyaroLogoMark size="md" />
        <div className="min-w-0">
          <p className="truncate text-base font-bold text-lavender-white">Monyaro</p>
          <p className="truncate text-xs text-muted">{t('tagline')}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`sidebar-nav-item flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive ? 'is-active text-lavender-white' : 'text-lavender-white/62 hover:bg-white/[0.06] hover:text-lavender-white'
              } ${isArabic ? 'flex-row-reverse justify-end' : ''}`}
            >
              <Icon size={18} />
              <span className="truncate">{t(item.label)}</span>
            </button>
          );
        })}
      </nav>

      <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-muted">Monyaro v0.1.0</p>
    </aside>
  );
}
