import { useState } from 'react';
import AuthCard from './AuthCard.jsx';

export default function Login({ lang, onSubmit, isSubmitting, errorMessage, onSwitchRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const copy = lang === 'ar'
    ? {
        title: 'سجّل دخول',
        subtitle: 'ادخل إلى حسابك لمتابعة بياناتك من أي جهاز.',
        email: 'البريد الإلكتروني',
        password: 'كلمة المرور',
        submit: 'سجّل دخول',
        footer: 'ليس لديك حساب؟',
        switchAction: 'اعمل حساب'
      }
    : {
        title: 'Log in',
        subtitle: 'Access your account and continue your tracking.',
        email: 'Email',
        password: 'Password',
        submit: 'Log in',
        footer: "Don't have an account?",
        switchAction: 'Create account'
      };

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    await onSubmit({ email, password });
  }

  return (
    <form onSubmit={handleSubmit}>
      <AuthCard
        title={copy.title}
        subtitle={copy.subtitle}
        errorMessage={errorMessage}
        footer={(
          <p>
            {copy.footer}{' '}
            <button type="button" onClick={onSwitchRegister} className="font-semibold text-highlight">
              {copy.switchAction}
            </button>
          </p>
        )}
      >
        <label className="block">
          <span className="text-sm text-white/74">{copy.email}</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input-premium mt-2 h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight"
          />
        </label>

        <label className="block">
          <span className="text-sm text-white/74">{copy.password}</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input-premium mt-2 h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight"
          />
        </label>

        <button type="submit" disabled={isSubmitting} className="primary-button mt-1 min-h-12 w-full rounded-lg px-4 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">
          {isSubmitting ? '...' : copy.submit}
        </button>
      </AuthCard>
    </form>
  );
}
