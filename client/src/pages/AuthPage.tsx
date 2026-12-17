import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  User as UserIcon,
  Phone,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { useAppDispatch, useAppSelector } from '../store';
import { loginUser, registerUser, clearError } from '../store/authSlice';
import { authService } from '../services/authService';

type Mode = 'login' | 'register' | 'forgot';

/* ------------------------------------------------------------------ */
/*  Text for each screen                                               */
/* ------------------------------------------------------------------ */

const PANEL_COPY: Record<Mode, { title: string; text: string }> = {
  login: {
    title: 'Welcome back to your radiance routine',
    text: 'Your orders and offers, all in one place.',
  },
  register: {
    title: 'Begin your radiance routine',
    text: 'Create your Hydra 24n account in under a minute.',
  },
  forgot: {
    title: "Let's get you back in",
    text: 'A reset link is on its way as soon as you ask for it.',
  },
};

const FORM_COPY: Record<Mode, { title: string; text: string }> = {
  login: {
    title: 'Welcome back',
    text: 'Sign in to track your orders and check out faster.',
  },
  register: {
    title: 'Create your account',
    text: 'Just a few details and you are ready to shop.',
  },
  forgot: {
    title: 'Reset your password',
    text: "Enter your account email and we'll send you a reset link.",
  },
};

const BENEFITS = [
  'Track every order in one place',
  'Quicker checkout next time',
  'Early word on offers and new launches',
];

/* ------------------------------------------------------------------ */
/*  One input field (label + icon + input)                             */
/*  Kept outside the page component so inputs never lose focus.        */
/* ------------------------------------------------------------------ */

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon: LucideIcon;
  labelAction?: React.ReactNode;
  trailing?: React.ReactNode;
}

const Field: React.FC<FieldProps> = ({ id, label, icon: Icon, labelAction, trailing, ...inputProps }) => (
  <div>
    <div className="mb-1.5 flex items-center justify-between">
      <label htmlFor={id} className="text-[13px] font-semibold text-[#13382B]">
        {label}
      </label>
      {labelAction}
    </div>
    <div className="group relative">
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9AA8A1] transition-colors group-focus-within:text-[#13382B]"
      />
      <input
        id={id}
        {...inputProps}
        className={`h-12 w-full rounded-xl border border-[#E4DED5] bg-[#FCFBF9] pl-11 ${
          trailing ? 'pr-12' : 'pr-4'
        } text-base text-[#13382B] placeholder:text-[#A9B3AE] transition focus:border-[#13382B] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#85CED1]/30 sm:text-sm`}
      />
      {trailing}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();

  const { isAuthenticated, user, loading, error } = useAppSelector((state) => state.auth);
  const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
  const fromPath = fromState?.pathname ? `${fromState.pathname}${fromState.search || ''}` : '';
  const rawRedirect = searchParams.get('redirect') || fromPath || '/';
  // Only allow same-site paths ("//evil.com" and "/\evil.com" would leave the site)
  const redirectPath =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/\\')
      ? rawRedirect
      : '/';

  // 'login' | 'register' | 'forgot'
  const [mode, setMode] = useState<Mode>('login');

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');
  const [forgotStatus, setForgotStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [forgotLoading, setForgotLoading] = useState(false);

  useEffect(() => {
    dispatch(clearError());
    setShowPassword(false);
  }, [mode, dispatch]);

  // Redirect after login (replace, so "Back" doesn't return to the login page)
  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'sales_manager') {
        navigate('/admin/sales-portal', { replace: true });
      } else {
        navigate(redirectPath, { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate, redirectPath]);

  const openForgot = () => {
    setForgotEmail(email);
    setForgotMsg('');
    setForgotStatus('idle');
    setMode('forgot');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await dispatch(loginUser({ email, password }));
    } else if (mode === 'register') {
      await dispatch(
        registerUser({
          name,
          email,
          password,
          phone: phone || undefined,
        })
      );
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotMsg('');
    setForgotStatus('idle');

    try {
      const res = await authService.forgotPassword(forgotEmail);
      setForgotMsg(res.message || 'Password reset link sent to your email.');
      setForgotStatus('success');
    } catch (err: any) {
      setForgotMsg(err.message || 'Error sending reset email.');
      setForgotStatus('error');
    } finally {
      setForgotLoading(false);
    }
  };

  const panel = PANEL_COPY[mode];
  const form = FORM_COPY[mode];

  const primaryButton =
    'flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#85CED1] text-[13px] font-bold uppercase tracking-[0.14em] text-[#0C241B] shadow-lg shadow-[#13382B]/15 transition-all hover:bg-[#6FBEC2] hover:shadow-xl active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#85CED1]/40 disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAF8F5] px-4 py-10 sm:px-6 sm:py-14">
      {/* Soft background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-[#85CED1]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -right-32 h-[520px] w-[520px] rounded-full bg-[#C5A880]/15 blur-3xl"
      />

    
      {/* Card */}
      <div className="relative w-full max-w-5xl overflow-hidden rounded-[28px] border border-[#ECE6DD] bg-white shadow-[0_40px_90px_-40px_rgba(19,56,43,0.45)] lg:grid lg:min-h-[620px] lg:grid-cols-12">
        {/* ---------------- Left brand panel (desktop) ---------------- */}
        <aside
          className="relative hidden overflow-hidden p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:p-12"
          style={{
            background:
              'radial-gradient(120% 90% at 0% 0%, #1F5A45 0%, #13382B 48%, #0C2A1F 100%)',
          }}
        >
          {/* Water-ripple rings */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 400"
            className="pointer-events-none absolute -bottom-60 -right-60 h-[560px] w-[560px] text-[#85CED1]"
          >
            {[36, 72, 108, 144, 180].map((r, i) => (
              <circle
                key={r}
                cx="200"
                cy="200"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeOpacity={0.34 - i * 0.055}
              />
            ))}
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 top-1/3 h-56 w-56 rounded-full bg-[#85CED1]/10 blur-3xl"
          />

          <div className="relative z-10">
            <span className="text-[11px] font-semibold tracking-[0.28em] text-[#C5A880]">
              HYDRA 24n · PROFESSIONAL BEAUTY
            </span>
            <h2 className="mt-5 font-serif text-[34px] font-medium leading-[1.15] xl:text-[38px]">
              {panel.title}
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#CCDED2]">{panel.text}</p>
          </div>

          <ul className="relative z-10 my-10 space-y-3.5">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-center gap-3 text-sm text-white/90">
                <CheckCircle2 aria-hidden="true" className="h-[18px] w-[18px] flex-shrink-0 text-[#85CED1]" />
                {b}
              </li>
            ))}
          </ul>

          <div className="relative z-10">
            <div className="mb-3 h-px w-10 bg-[#C5A880]" />
            <p className="font-serif text-xl italic text-white/90">Where Hydration Meets Radiance.</p>
          </div>
        </aside>

        {/* ---------------- Right form panel ---------------- */}
        <section className="flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-12 lg:col-span-7 xl:px-16">
          <div className="mx-auto w-full max-w-md">
            {/* Heading */}
            <div className="mb-7">
              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2E6B48] hover:text-[#13382B]"
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  Back to sign in
                </button>
              )}
              <h1 className="font-serif text-[30px] font-semibold leading-tight text-[#13382B] sm:text-[34px]">
                {form.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7A73]">{form.text}</p>
            </div>

            {mode === 'forgot' ? (
              /* ---------------- Forgot password ---------------- */
              <form onSubmit={handleForgotPassword} className="space-y-5">
                <Field
                  id="forgot-email"
                  label="Email address"
                  icon={Mail}
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />

                {forgotMsg && (
                  <div
                    role={forgotStatus === 'error' ? 'alert' : 'status'}
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px] font-medium ${
                      forgotStatus === 'error'
                        ? 'border-red-100 bg-red-50 text-red-700'
                        : 'border-[#D5E8DA] bg-[#EAF1EB] text-[#2E6B48]'
                    }`}
                  >
                    {forgotStatus !== 'error' && (
                      <CheckCircle2 aria-hidden="true" className="mt-px h-4 w-4 flex-shrink-0" />
                    )}
                    <span>{forgotMsg}</span>
                  </div>
                )}

                <button type="submit" disabled={forgotLoading} className={primaryButton}>
                  {forgotLoading ? (
                    <>
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                      Sending…
                    </>
                  ) : (
                    <>
                      Send reset link
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* ---------------- Sign in / Create account ---------------- */
              <>
                {/* Tabs */}
                <div role="tablist" aria-label="Account" className="mb-7 grid grid-cols-2 rounded-full bg-[#F3EFE9] p-1">
                  {(['login', 'register'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      onClick={() => setMode(m)}
                      className={`rounded-full py-2.5 text-[13px] font-semibold transition-all ${
                        mode === m
                          ? 'bg-white text-[#13382B] shadow-[0_2px_10px_-2px_rgba(19,56,43,0.18)]'
                          : 'text-[#7A8781] hover:text-[#13382B]'
                      }`}
                    >
                      {m === 'login' ? 'Sign in' : 'Create account'}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {mode === 'register' && (
                    <Field
                      id="name"
                      label="Full name"
                      icon={UserIcon}
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  )}

                  <Field
                    id="email"
                    label="Email address"
                    icon={Mail}
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  {mode === 'register' && (
                    <Field
                      id="phone"
                      label="Mobile number (optional)"
                      icon={Phone}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="For delivery updates"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  )}

                  <Field
                    id="password"
                    label="Password"
                    icon={Lock}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder={mode === 'login' ? 'Enter your password' : 'Create a password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    labelAction={
                      mode === 'login' ? (
                        <button
                          type="button"
                          onClick={openForgot}
                          className="text-[12px] font-semibold text-[#2E6B48] hover:text-[#13382B] hover:underline"
                        >
                          Forgot password?
                        </button>
                      ) : undefined
                    }
                    trailing={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#9AA8A1] transition hover:bg-[#F3EFE9] hover:text-[#13382B]"
                      >
                        {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                      </button>
                    }
                  />

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700"
                    >
                      {error}
                    </div>
                  )}

                  <button type="submit" disabled={loading} className={`${primaryButton} !mt-7`}>
                    {loading ? (
                      <>
                        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                        {mode === 'login' ? 'Signing in…' : 'Creating account…'}
                      </>
                    ) : (
                      <>
                        {mode === 'login' ? 'Sign in' : 'Create account'}
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-6 text-center text-[13px] text-[#6B7A73]">
                  {mode === 'login' ? 'New to Hydra 24n? ' : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                    className="font-semibold text-[#13382B] underline-offset-4 hover:underline"
                  >
                    {mode === 'login' ? 'Create an account' : 'Sign in'}
                  </button>
                </p>
              </>
            )}
          </div>
        </section>
      </div>

      {/* Back to shop */}
      <Link
        to="/"
        className="relative mt-8 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6B7A73] hover:text-[#13382B]"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Continue shopping
      </Link>
    </div>
  );
};