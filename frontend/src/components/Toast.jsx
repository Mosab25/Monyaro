import { Check } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const show = useCallback((message, action) => {
    setToast({ message, action });
    window.clearTimeout(show.timer);
    show.timer = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const value = useMemo(() => ({ show, clear: () => setToast(null) }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <div className="fixed inset-x-0 top-4 z-50 px-4 lg:inset-x-auto lg:right-6 lg:top-6 lg:w-[380px]">
          <div className="toast-premium glass flex min-h-14 items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm">
            <span className="toast-success-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-black">
              <Check size={14} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-white">Monyaro</span>
              <span className="block truncate text-xs text-white/70">{toast.message}</span>
            </span>
            {toast.action && (
              <button type="button" className="chip-button rounded-lg px-2 py-1 text-xs font-semibold text-highlight" onClick={toast.action.onClick}>
                {toast.action.label}
              </button>
            )}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
