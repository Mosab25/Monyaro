import { useEffect, useSyncExternalStore } from 'react';
import { getSettings, settingsStore } from '../store/settingsStore.js';
import { translations } from './translations.js';

export function useI18n() {
  const settings = useSyncExternalStore(settingsStore.subscribe, getSettings, getSettings);
  const lang = settings.language;

  useEffect(() => {
    document.documentElement.lang = lang === 'ar' ? 'ar' : 'en';
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  return {
    lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    t: (key) => translations[lang]?.[key] || translations.en[key] || key
  };
}
