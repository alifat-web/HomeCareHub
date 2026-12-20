import { useState, type FormEvent } from 'react';
import { Loader2, Lock, Mail, UserRound, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import type { Locale, TranslationKey } from '@/i18n';

type ModalMode = 'sign-in' | 'sign-up';

type AuthErrorKey = 'authAccountExists' | 'authInvalidCredentials' | 'authGenericError';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal({ mode, locale, t, onClose, onModeChange }: {
  mode: ModalMode;
  locale: Locale;
  t: (key: TranslationKey) => string;
  onClose: () => void;
  onModeChange: (mode: ModalMode) => void;
}) {
  const { signIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [working, setWorking] = useState(false);
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(null);

  const isSignUp = mode === 'sign-up';

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (working) return;

    if (!emailPattern.test(email.trim())) {
      setErrorKey('authGenericError');
      return;
    }
    if (password.length < 6 || (isSignUp && fullName.trim().length < 2)) {
      setErrorKey('authGenericError');
      return;
    }

    setWorking(true);
    setErrorKey(null);
    try {
      if (isSignUp) {
        await signUp(email.trim(), password, fullName.trim());
      } else {
        await signIn(email.trim(), password);
      }
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.includes('already registered') || message.includes('User already')) {
        setErrorKey('authAccountExists');
      } else if (message.includes('Invalid login') || message.includes('invalid credentials')) {
        setErrorKey('authInvalidCredentials');
      } else {
        setErrorKey('authGenericError');
      }
      setWorking(false);
    }
  };

  const inputClass = 'w-full rounded-xl border border-[#dfe6f0] bg-[#fbfcfe] px-4 py-3 text-sm font-medium text-[#12243e] outline-none transition focus:border-[#8eb4f5] focus:ring-4 focus:ring-[#1959d1]/10 placeholder:text-[#9ba8ba]';
  const labelClass = 'mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8190a7]';

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#12243e]/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-[26px] bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <p className="section-eyebrow">HomeCareHub</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#12243e]">
              {isSignUp ? t('createAccount') : t('welcomeBack')}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#8290a4]">
              {isSignUp ? t('signUpToContinue') : t('signInToContinue')}
            </p>
          </div>
          <button onClick={onClose} aria-label={t('close')} className="rounded-xl border border-[#e0e7f0] bg-white p-2 text-[#8190a7] transition hover:text-[#12243e]"><X size={18} /></button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-[#f2f6fb] p-1">
          {(['sign-in', 'sign-up'] as ModalMode[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => { onModeChange(item); setErrorKey(null); }}
              className={`rounded-lg py-2.5 text-xs font-extrabold transition ${mode === item ? 'bg-white text-[#1959d1] shadow-sm' : 'text-[#728199] hover:text-[#12243e]'}`}
            >
              {item === 'sign-in' ? t('signInTab') : t('signUpTab')}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {isSignUp && (
            <div>
              <label htmlFor="auth-fullname" className={labelClass}>{t('fullName')}</label>
              <div className="relative">
                <UserRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9ba8ba]" />
                <input id="auth-fullname" type="text" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder={t('fullNamePlaceholder')} autoComplete="name" className={`${inputClass} pl-10`} />
              </div>
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className={labelClass}>{t('email')}</label>
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9ba8ba]" />
              <input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t('emailPlaceholder')} autoComplete="email" className={`${inputClass} pl-10`} />
            </div>
          </div>
          <div>
            <label htmlFor="auth-password" className={labelClass}>{t('password')}</label>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9ba8ba]" />
              <input id="auth-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t('passwordPlaceholder')} autoComplete={isSignUp ? 'new-password' : 'current-password'} className={`${inputClass} pl-10`} />
            </div>
          </div>

          {errorKey && (
            <p role="alert" className="rounded-xl bg-[#fdeeee] px-4 py-3 text-xs font-bold text-[#b3424a]">{t(errorKey)}</p>
          )}

          <button
            type="submit"
            disabled={working}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1959d1] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#1959d1]/20 transition hover:bg-[#1248b0] disabled:cursor-not-allowed disabled:bg-[#c4d2e7] disabled:shadow-none"
          >
            {working && <Loader2 size={16} className="animate-spin" />}
            {working ? t('authWorking') : isSignUp ? t('authSubmitSignUp') : t('authSubmitSignIn')}
          </button>
          <p className="text-center text-[11px] font-medium leading-5 text-[#94a1b3]">{t('authRequiredNote')} <span className="sr-only">({locale})</span></p>
        </form>
      </div>
    </div>
  );
}
