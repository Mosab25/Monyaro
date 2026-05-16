import { ArrowRight, Globe2, LogIn, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useI18n } from '../../i18n/useI18n.js';

export default function Intro({ onContinue, onAuthAction }) {
  const { lang } = useI18n();
  const [selectedLanguage, setSelectedLanguage] = useState(lang || 'en');
  const copy = useMemo(() => getCopy(selectedLanguage), [selectedLanguage]);
  const isArabic = selectedLanguage === 'ar';

  return (
    <section className="welcome-screen flex min-h-[calc(100vh-2.5rem)] flex-col justify-between py-4" dir={isArabic ? 'rtl' : 'ltr'}>
      <div className="welcome-hero relative flex min-h-[62vh] flex-col justify-between overflow-hidden rounded-lg border border-white/10 bg-base p-6 shadow-[0_30px_90px_rgba(0,0,0,0.5)]">
        <div className="intro-ring intro-ring-a" />
        <div className="intro-ring intro-ring-b" />

        <div className="relative z-10 flex items-center justify-between">
          <img src="/logo.png" alt="Monyaro Logo" className="h-20 w-20 rounded-2xl object-cover shadow-[0_16px_42px_rgba(113,82,150,0.34)]" />
          <button type="button" onClick={() => onContinue(selectedLanguage)} className="secondary-button min-h-10 px-4 text-xs">
            {copy.continueGuest}
          </button>
        </div>

        <div className="relative z-10 welcome-copy max-w-[21rem]">
          <p className="label-md text-highlight">{copy.eyebrow}</p>
          <h1 className="mt-3 text-4xl font-black leading-tight tracking-normal text-white">
            {copy.title}
          </h1>
          <p className="mt-4 body-md text-white/68">
            {copy.message}
          </p>
          <div className="mt-6 grid gap-2">
            {copy.chips.map((chip) => (
              <span key={chip} className="welcome-chip rounded-lg px-3 py-3 text-sm font-semibold text-lavender-white/84">
                {chip}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="stagger mt-5 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onAuthAction?.('register', selectedLanguage)}
            className="chip-button flex min-h-12 items-center justify-center gap-2 rounded-lg text-sm font-semibold text-lavender-white"
          >
            <UserPlus size={16} />
            {copy.createAccount}
          </button>
          <button
            type="button"
            onClick={() => onAuthAction?.('login', selectedLanguage)}
            className="chip-button flex min-h-12 items-center justify-center gap-2 rounded-lg text-sm font-semibold text-lavender-white"
          >
            <LogIn size={16} />
            {copy.login}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSelectedLanguage('en')}
            className={`chip-button min-h-12 rounded-lg text-sm font-black ${selectedLanguage === 'en' ? 'bg-highlight text-lavender-white shadow-glow' : 'text-lavender-white/80'}`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setSelectedLanguage('ar')}
            className={`chip-button min-h-12 rounded-lg text-sm font-black ${selectedLanguage === 'ar' ? 'bg-highlight text-lavender-white shadow-glow' : 'text-lavender-white/80'}`}
          >
            العربية
          </button>
        </div>

        <button
          type="button"
          onClick={() => onContinue(selectedLanguage)}
          className="primary-button flex min-h-14 w-full items-center justify-between rounded-lg px-4 font-black text-white shadow-glow"
        >
          <span className="flex items-center gap-2">
            <Globe2 size={19} />
            {copy.continueGuest}
          </span>
          <ArrowRight className={isArabic ? 'rotate-180' : ''} size={20} />
        </button>
      </div>
    </section>
  );
}

function getCopy(lang) {
  if (lang === 'ar') {
    return {
      eyebrow: 'Monyaro',
      title: 'مرحباً بك في Monyaro',
      message: 'أموالك منظمة بطريقة أسهل وأكثر أناقة.',
      chips: ['تابع رصيدك', 'تحكم في مصروفاتك', 'خطّط لخروجاتك بسهولة'],
      createAccount: 'اعمل حساب',
      login: 'سجّل دخول',
      continueGuest: 'كمل كضيف'
    };
  }

  return {
    eyebrow: 'Monyaro',
    title: 'Welcome to Monyaro',
    message: 'Your money, beautifully organized.',
    chips: ['Track your balance', 'Control your spending', 'Plan your outings'],
    createAccount: 'Create account',
    login: 'Log in',
    continueGuest: 'Continue as Guest'
  };
}
