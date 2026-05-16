import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Login from './Login.jsx';
import Register from './Register.jsx';
import { loginWithEmail, registerWithEmail } from './authApi.js';

export default function AuthModal({ open, initialMode = 'login', lang, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState(initialMode);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setErrorMessage('');
    setIsSubmitting(false);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleLogin(payload) {
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const session = await loginWithEmail(payload);
      onAuthSuccess(session);
    } catch (error) {
      setErrorMessage(error.message || 'Unable to log in');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRegister(payload) {
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const session = await registerWithEmail(payload);
      onAuthSuccess(session);
    } catch (error) {
      setErrorMessage(error.message || 'Unable to create account');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end bg-black/70 p-3 backdrop-blur-sm lg:items-center lg:justify-center lg:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[480px] rounded-lg border border-white/10 bg-soft/96 p-3 shadow-[0_30px_80px_rgba(0,0,0,0.6)] lg:p-4">
        <button
          type="button"
          title={lang === 'ar' ? 'إغلاق' : 'Close'}
          onClick={onClose}
          className="icon-button absolute right-3 top-3 z-10"
        >
          <X size={18} />
        </button>

        {mode === 'login' ? (
          <Login
            lang={lang}
            onSubmit={handleLogin}
            isSubmitting={isSubmitting}
            errorMessage={errorMessage}
            onSwitchRegister={() => {
              setMode('register');
              setErrorMessage('');
            }}
          />
        ) : (
          <Register
            lang={lang}
            onSubmit={handleRegister}
            isSubmitting={isSubmitting}
            errorMessage={errorMessage}
            onSwitchLogin={() => {
              setMode('login');
              setErrorMessage('');
            }}
          />
        )}
      </div>
    </div>
  );
}
