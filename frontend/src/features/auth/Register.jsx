import { useState } from 'react';
import AuthCard from './AuthCard.jsx';

export default function Register({ lang, onSubmit, isSubmitting, errorMessage, onSwitchLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState('');

  const copy = lang === 'ar'
    ? {
        title: 'اعمل حساب',
        subtitle: 'أنشئ حسابك واحفظ بياناتك بشكل آمن.',
        name: 'الاسم',
        email: 'البريد الإلكتروني',
        password: 'كلمة المرور',
        confirmPassword: 'تأكيد كلمة المرور',
        submit: 'إنشاء الحساب',
        footer: 'لديك حساب بالفعل؟',
        switchAction: 'سجّل دخول',
        mismatch: 'كلمتا المرور غير متطابقتين.'
      }
    : {
        title: 'Create account',
        subtitle: 'Create your account and keep your data secure.',
        name: 'Name',
        email: 'Email',
        password: 'Password',
        confirmPassword: 'Confirm password',
        submit: 'Create account',
        footer: 'Already have an account?',
        switchAction: 'Log in',
        mismatch: 'Passwords do not match.'
      };

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    if (password !== confirmPassword) {
      setLocalError(copy.mismatch);
      return;
    }
    setLocalError('');
    await onSubmit({ name, email, password });
  }

  return (
    <form onSubmit={handleSubmit}>
      <AuthCard
        title={copy.title}
        subtitle={copy.subtitle}
        errorMessage={localError || errorMessage}
        footer={(
          <p>
            {copy.footer}{' '}
            <button type="button" onClick={onSwitchLogin} className="font-semibold text-highlight">
              {copy.switchAction}
            </button>
          </p>
        )}
      >
        <label className="block">
          <span className="text-sm text-white/74">{copy.name}</span>
          <input
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input-premium mt-2 h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight"
          />
        </label>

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
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input-premium mt-2 h-12 w-full rounded-lg border border-white/10 bg-surface2 px-3 outline-none focus:border-highlight"
          />
        </label>

        <label className="block">
          <span className="text-sm text-white/74">{copy.confirmPassword}</span>
          <input
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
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
