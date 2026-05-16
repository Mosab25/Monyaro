const defaultSettings = {
  language: detectLanguage(),
  privateMode: false,
  dailyLimit: 0,
  safeBalance: 0,
  currency: 'EGP'
};

const STORAGE_KEY = 'monyaro_settings';
let settings = loadSettings();
const listeners = new Set();

function detectLanguage() {
  if (typeof navigator === 'undefined') return 'en';
  return navigator.language?.startsWith('ar') ? 'ar' : 'en';
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

function emit() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  listeners.forEach((listener) => listener());
}

export function getSettings() {
  return settings;
}

export const settingsStore = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  update(patch) {
    settings = { ...settings, ...patch };
    emit();
  },
  reset() {
    settings = defaultSettings;
    emit();
  }
};
