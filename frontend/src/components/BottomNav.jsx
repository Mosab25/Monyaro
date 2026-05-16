import { useI18n } from '../i18n/useI18n.js';
import { navigationItems } from '../app/navigation.js';

export default function BottomNav({ activeView, onChange }) {
  const { t } = useI18n();
  const navItems = navigationItems.filter((item) => item.mobile);

  return (
    <nav className="bottom-nav fixed inset-x-0 bottom-0 z-50 mx-auto w-full lg:hidden">
      <div className="bottom-nav-inner grid grid-cols-5 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={t(item.label)}
              onClick={() => onChange(item.id)}
              className={`nav-button ${item.featured ? 'is-outing' : ''} ${isActive ? 'is-active' : ''}`}
            >
              <span className={item.featured ? 'nav-icon-shell' : 'nav-icon'}>
                <Icon size={item.featured ? 21 : 19} strokeWidth={isActive ? 2.55 : 2.15} />
              </span>
              <span className="nav-label">{t(item.label)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
