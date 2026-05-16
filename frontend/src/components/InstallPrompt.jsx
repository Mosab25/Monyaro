import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function InstallPrompt() {
  const [prompt, setPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('monyaro_install_dismissed') === 'true');

  useEffect(() => {
    const handler = (event) => {
      event.preventDefault();
      setPrompt(event);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!prompt || dismissed) return null;

  async function install() {
    await prompt.prompt();
    setPrompt(null);
  }

  function dismiss() {
    localStorage.setItem('monyaro_install_dismissed', 'true');
    setDismissed(true);
  }

  return (
    <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-highlight/25 bg-highlight/10 px-3 py-2 text-sm text-white">
      <span className="flex items-center gap-2">
        <Download size={16} className="text-highlight" />
        Install Monyaro
      </span>
      <span className="flex gap-2">
        <button type="button" className="chip-button rounded-lg bg-white/8 px-2 py-1 text-xs" onClick={dismiss}>Later</button>
        <button type="button" className="chip-button rounded-lg bg-highlight px-2 py-1 text-xs font-bold" onClick={install}>Install</button>
      </span>
    </div>
  );
}
