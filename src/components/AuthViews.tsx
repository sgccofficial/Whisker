import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  USERNAME_MAX_LENGTH,
  checkUsernameAvailability,
  mapAuthError,
  sanitizeUsernameInput,
  validateUsernameFormat,
} from '../services/authService';
import { PRIVACY_MESSAGE } from './ExperienceChrome';
import { MochiCharacter } from './Characters';

export type AuthMode = 'signin' | 'register' | 'reset';

type UsernameCheckState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'available' }
  | { status: 'invalid'; message: string };

interface AuthScreenProps {
  onSuccess?: () => void;
  title?: string;
  subtitle?: string;
  initialMode?: AuthMode;
}

export const AuthCard: React.FC<AuthScreenProps> = ({
  onSuccess,
  title,
  subtitle,
  initialMode = 'signin',
}) => {
  const { signInEmail, registerEmail, signInGoogle, sendPasswordReset } = useAuth();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameNotice, setUsernameNotice] = useState<string | null>(null);
  const [usernameCheck, setUsernameCheck] = useState<UsernameCheckState>({ status: 'idle' });
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setInfo(null);
  }, [initialMode]);

  // Debounced live format + uniqueness check during registration
  useEffect(() => {
    if (mode !== 'register') {
      setUsernameCheck({ status: 'idle' });
      return;
    }
    const raw = username.trim();
    if (!raw) {
      setUsernameCheck({ status: 'idle' });
      return;
    }
    const fmt = validateUsernameFormat(raw);
    if (!fmt.valid) {
      setUsernameCheck({
        status: 'invalid',
        message: fmt.error || 'Please choose a valid username.',
      });
      return;
    }
    let cancelled = false;
    setUsernameCheck({ status: 'checking' });
    const timer = window.setTimeout(async () => {
      const res = await checkUsernameAvailability(raw);
      if (cancelled) return;
      if (res.available) {
        setUsernameCheck({ status: 'available' });
      } else {
        setUsernameCheck({
          status: 'invalid',
          message: res.error || 'That username is already taken.',
        });
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInEmail(identifier, password);
        onSuccess?.();
      } else if (mode === 'register') {
        if (!displayName.trim()) {
          setError('Please enter your name.');
          setSubmitting(false);
          return;
        }
        const fmt = validateUsernameFormat(username);
        if (!fmt.valid) {
          setError(fmt.error || 'Please choose a valid username.');
          setSubmitting(false);
          return;
        }
        if (usernameCheck.status === 'invalid') {
          setError(usernameCheck.message);
          setSubmitting(false);
          return;
        }
        await registerEmail(email, password, displayName, username);
        setInfo('Account created! Please check your inbox to verify your email address.');
        onSuccess?.();
      } else {
        await sendPasswordReset(email);
        setInfo('Password reset link sent. Check your inbox (and spam folder).');
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await signInGoogle();
      onSuccess?.();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const heading =
    title ??
    (mode === 'signin'
      ? 'Sign in to Whisker'
      : mode === 'register'
        ? 'Create your Whisker account'
        : 'Reset your password');

  const desc =
    subtitle ??
    (mode === 'signin'
      ? 'Keep your cards, decks, letters, and scrapbooks synced across devices.'
      : mode === 'register'
        ? 'Start saving and sharing keepsakes with a private creator account.'
        : 'Enter the email address for your account and we will send a reset link.');

  return (
    <div className="w-full max-w-md mx-auto paper-card rounded-2xl p-6 sm:p-8">
      <div className="flex flex-col items-center text-center mb-6">
        <MochiCharacter mood="waving" size={76} className="mb-2" />
        <h2
          className="text-2xl sm:text-3xl font-medium text-[#2E2925]"
          style={{ fontFamily: 'var(--font-serif-story)' }}
        >
          {heading}
        </h2>
        <p className="mt-2 text-sm text-[#645B53] leading-relaxed">{desc}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-[#FDF2F0] border border-[#C97B72]/35 px-3.5 py-2.5 text-xs text-[#8C3F37]"
        >
          {error}
        </div>
      )}

      {info && (
        <div
          role="status"
          className="mb-4 rounded-xl bg-[#F3F8F2] border border-[#6C8E68]/30 px-3.5 py-2.5 text-xs text-[#3C563B]"
        >
          {info}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[#5C534B] mb-1">Your name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="name"
                placeholder="e.g. Whisker"
                required
                className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#2E2925]/45"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-medium text-[#5C534B]">Username</label>
                {usernameCheck.status === 'checking' && (
                  <span className="text-[11px] text-[#8C8278]">Checking…</span>
                )}
                {usernameCheck.status === 'available' && (
                  <span className="text-[11px] font-medium text-[#4A6B4A]">Available</span>
                )}
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  const { value: cleaned, stripped } = sanitizeUsernameInput(e.target.value);
                  setUsername(cleaned);
                  setUsernameNotice(
                    stripped ? 'Use only English letters, numbers, _ and . (no spaces).' : null
                  );
                }}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={USERNAME_MAX_LENGTH}
                placeholder="e.g. whisker.love"
                required
                className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#2E2925]/45"
              />
              {usernameNotice ? (
                <p role="alert" className="mt-1 text-[11px] text-[#8C3F37]">
                  {usernameNotice}
                </p>
              ) : usernameCheck.status === 'invalid' ? (
                <p role="alert" className="mt-1 text-[11px] text-[#8C3F37]">
                  {usernameCheck.message}
                </p>
              ) : (
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#8C8278]">
                  <span>3–15 characters: letters, numbers, _ and . only.</span>
                  <span className="tabular-nums shrink-0">{username.length}/{USERNAME_MAX_LENGTH}</span>
                </div>
              )}
            </div>
          </>
        )}

        {mode === 'signin' ? (
          <div>
            <label className="block text-xs font-medium text-[#5C534B] mb-1">
              Email or username
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com or whisker.love"
              required
              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#2E2925]/45"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium text-[#5C534B] mb-1">Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              required
              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#2E2925]/45"
            />
          </div>
        )}

        {mode !== 'reset' && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-[#5C534B]">Password</label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-xs text-[#7B7167] hover:text-[#2E2925] underline underline-offset-2"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              placeholder="At least 6 characters"
              minLength={6}
              required
              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#2E2925]/45"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] disabled:opacity-60 transition-colors mt-1"
        >
          <span>
            {submitting
              ? 'Please wait…'
              : mode === 'signin'
                ? 'Sign in'
                : mode === 'register'
                  ? 'Create account'
                  : 'Send reset link'}
          </span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>

      {mode !== 'reset' && (
        <>
          <div className="my-5 flex items-center gap-3 text-[11px] text-[#8C8278]">
            <span className="h-px flex-1 bg-[#2E2925]/10" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#2E2925]/10" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogle}
            className="w-full inline-flex items-center justify-center gap-2.5 min-h-[46px] rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-60 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
        </>
      )}

      <div className="mt-5 text-center text-xs text-[#645B53] space-y-2">
        {mode === 'signin' && (
          <p>
            New to Whisker?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setInfo(null);
              }}
              className="font-medium text-[#2E2925] underline underline-offset-2"
            >
              Create an account
            </button>
          </p>
        )}
        {mode === 'register' && (
          <p>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setInfo(null);
              }}
              className="font-medium text-[#2E2925] underline underline-offset-2"
            >
              Sign in
            </button>
          </p>
        )}
        {mode === 'reset' && (
          <p>
            Remembered it?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setInfo(null);
              }}
              className="font-medium text-[#2E2925] underline underline-offset-2"
            >
              Back to sign in
            </button>
          </p>
        )}
        <p className="text-[11px] text-[#8C8278] pt-1">{PRIVACY_MESSAGE}</p>
      </div>
    </div>
  );
};

export const EmailVerificationBanner: React.FC = () => {
  const { user, isEmailVerified, sendVerification, refreshUser } = useAuth();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  if (!user || isEmailVerified) return null;

  const handleResend = async () => {
    setSending(true);
    setStatus(null);
    try {
      await sendVerification();
      setStatus('Verification email sent. Check your inbox.');
    } catch (err) {
      setStatus(mapAuthError(err));
    } finally {
      setSending(false);
    }
  };

  const handleCheck = async () => {
    setChecking(true);
    setStatus(null);
    try {
      const ok = await refreshUser();
      setStatus(
        ok
          ? 'Email verified! Your creations can now sync and publish.'
          : 'Still waiting for verification — open the link in your email, then tap again.'
      );
    } catch (err) {
      setStatus(mapAuthError(err));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="status"
      className="rounded-2xl border border-[#C69C6D]/40 bg-[#FDF7EC] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <Mail className="w-5 h-5 text-[#A47743] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-[#4F4336]">
          <p className="font-medium text-[#2E2925]">Verify your email to enable cloud sync</p>
          <p className="text-xs mt-0.5 text-[#645B53]">
            We sent a confirmation link to {user.email}.
          </p>
          {status && <p className="text-xs mt-1.5 font-medium text-[#4A6B4A]">{status}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleResend}
          disabled={sending}
          className="inline-flex items-center justify-center min-h-[38px] px-3.5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-xs font-medium text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-60"
        >
          {sending ? 'Sending…' : 'Resend'}
        </button>
        <button
          type="button"
          onClick={handleCheck}
          disabled={checking}
          className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34] disabled:opacity-60"
        >
          {checking ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>I&apos;ve verified</span>
        </button>
      </div>
    </div>
  );
};
