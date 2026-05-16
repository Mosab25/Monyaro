import { RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getOfflineQueue, syncOfflineQueue } from '../store/offlineQueue.js';
import { useToast } from './Toast.jsx';

export default function OfflineBanner() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [pending, setPending] = useState(0);
  const toast = useToast();

  useEffect(() => {
    const refreshQueue = () => getOfflineQueue().then((items) => setPending(items.length)).catch(() => setPending(0));
    const update = () => {
      setOnline(navigator.onLine);
      refreshQueue();
      if (navigator.onLine) {
        syncOfflineQueue().then((result) => {
          if (result.synced) toast.show(`Synced ${result.synced} offline item(s)`);
          refreshQueue();
        });
      }
    };
    refreshQueue();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    window.addEventListener('monyaro:queue-updated', refreshQueue);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      window.removeEventListener('monyaro:queue-updated', refreshQueue);
    };
  }, [toast]);

  if (online && !pending) return null;

  return (
    <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
      <span className="flex items-center gap-2">
        <WifiOff size={16} />
        {online ? `${pending} item(s) waiting to sync` : 'Offline mode'}
      </span>
      {online && pending > 0 && (
        <button type="button" className="chip-button flex items-center gap-1 rounded-lg bg-warning/10 px-2 py-1" onClick={() => syncOfflineQueue().then((result) => toast.show(`Synced ${result.synced} item(s)`))}>
          <RefreshCw size={14} />
          Sync
        </button>
      )}
    </div>
  );
}
