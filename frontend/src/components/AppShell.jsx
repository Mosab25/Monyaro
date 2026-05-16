import DesktopSidebar from './DesktopSidebar.jsx';

export default function AppShell({ children, activeView, onNavigate, showDesktopNav = true }) {
  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-[#070611] text-[#F1E5FF]">
      <div className="pointer-events-none fixed inset-0 hidden lg:block">
        <div className="absolute -top-40 right-20 h-[520px] w-[520px] rounded-full bg-[#715296]/14 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-[460px] w-[460px] rounded-full bg-[#2A0C4C]/26 blur-3xl" />
      </div>

      <div className={`relative z-10 min-h-dvh ${showDesktopNav ? 'lg:grid lg:grid-cols-[248px_minmax(0,1fr)]' : ''}`}>
        {showDesktopNav && <DesktopSidebar activeView={activeView} onNavigate={onNavigate} />}

        <main className="min-h-dvh">
          <div className="app-content min-h-dvh w-full pb-28 lg:pb-8">
            <div className="monyaro-content w-full">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
