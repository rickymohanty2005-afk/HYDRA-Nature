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

/* Innovation design tokens (day / night) */
const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const INK = 'text-[#0b0b0b] dark:text-[#f2f2f2]';
const MUTE = 'text-[#6b6b6b] dark:text-[#9a9a9a]';
const LINE = 'border-[#e6e6e6] dark:border-[#262626]';
const INKB = 'border-[#0b0b0b] dark:border-[#f2f2f2]';
const BG = 'bg-white dark:bg-[#0b0b0b]';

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
      <label htmlFor={id} className={`${TECH} text-[11px] font-semibold uppercase tracking-[0.09em] ${INK}`}>
        {label}
      </label>
      {labelAction}
    </div>
    <div className="group relative">
      <Icon
        aria-hidden="true"
        className={`pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 ${MUTE} transition-colors group-focus-within:text-[#0b0b0b] dark:group-focus-within:text-[#f2f2f2]`}
      />
      <input
        id={id}
        {...inputProps}
        className={`h-12 w-full rounded-[4px] border ${LINE} bg-[#fafafa] dark:bg-[#141414] pl-11 ${
          trailing ? 'pr-12' : 'pr-4'
        } text-base ${INK} placeholder:text-[#9a9a9a] transition focus:border-[#0b0b0b] focus:bg-white focus:outline-none dark:focus:border-[#f2f2f2] dark:focus:bg-[#0b0b0b] sm:text-sm`}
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

  const primaryButton = `${TECH} flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border ${INKB} bg-[#0b0b0b] text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b] dark:bg-[#f2f2f2] dark:text-[#0b0b0b] dark:hover:bg-transparent dark:hover:text-[#f2f2f2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0b0b0b] dark:focus-visible:ring-[#f2f2f2] disabled:cursor-not-allowed disabled:opacity-60`;

  return (
    <div className={`${DETAIL} ${BG} ${INK} relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6 sm:py-14`}>
      {/* Card */}
      <div className={`relative w-full max-w-5xl overflow-hidden rounded-[4px] border ${LINE} ${BG} lg:grid lg:min-h-[620px] lg:grid-cols-12`}>
        {/* ---------------- Left brand panel (desktop) ---------------- */}
        <aside className="relative hidden overflow-hidden bg-[#0b0b0b] p-10 text-white dark:border-r dark:border-[#262626] dark:bg-[#171717] lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:p-12">
          {/* Concentric dial rings (matching Innovation orb geometry) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 400"
            className="pointer-events-none absolute -bottom-56 -right-56 h-[540px] w-[540px] text-white"
          >
            {[40, 80, 120, 160, 195].map((r, i) => (
              <circle
                key={r}
                cx="200"
                cy="200"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeOpacity={0.18 - i * 0.03}
              />
            ))}
          </svg>

          <div className="relative z-10">
            <span className={`${TECH} text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60`}>
              HYDRA 24n · PROFESSIONAL BEAUTY
            </span>
            <h2 className={`${HEAD} mt-5 text-[32px] font-normal uppercase leading-[1.12] xl:text-[36px]`}>
              {panel.title}
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">{panel.text}</p>
          </div>

          <ul className="relative z-10 my-10 space-y-3.5">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-center gap-3 text-sm text-white/90">
                <CheckCircle2 aria-hidden="true" className="h-[18px] w-[18px] flex-shrink-0 text-white" />
                {b}
              </li>
            ))}
          </ul>

          <div className="relative z-10">
            <div className="mb-3 h-px w-10 bg-white/40" />
            <p className={`${HEAD} text-lg uppercase tracking-[0.04em] text-white/90`}>
              Where Hydration Meets Radiance.
            </p>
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
                  className={`${TECH} mb-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] ${MUTE} transition-colors hover:text-[#0b0b0b] dark:hover:text-[#f2f2f2]`}
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  Back to sign in
                </button>
              )}
              <h1 className={`${HEAD} text-[30px] font-normal uppercase leading-tight ${INK} sm:text-[36px]`}>
                {form.title}
              </h1>
              <p className={`mt-2 text-sm leading-relaxed ${MUTE}`}>{form.text}</p>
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
                    className={`flex items-start gap-2.5 rounded-[4px] border px-4 py-3 text-[13px] font-medium ${
                      forgotStatus === 'error'
                        ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'
                        : `${INKB} bg-[#f3f3f1] text-[#0b0b0b] dark:bg-[#171717] dark:text-[#f2f2f2]`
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
                <div
                  role="tablist"
                  aria-label="Account"
                  className={`mb-7 grid grid-cols-2 rounded-full border ${LINE} bg-[#f3f3f1] p-1 dark:bg-[#171717]`}
                >
                  {(['login', 'register'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      onClick={() => setMode(m)}
                      className={`${TECH} rounded-full py-2.5 text-xs font-semibold uppercase tracking-[0.08em] transition-all ${
                        mode === m
                          ? 'bg-[#0b0b0b] text-white dark:bg-[#f2f2f2] dark:text-[#0b0b0b]'
                          : `${MUTE} hover:text-[#0b0b0b] dark:hover:text-[#f2f2f2]`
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
                          className={`${TECH} text-[11px] font-semibold uppercase tracking-[0.06em] ${MUTE} underline-offset-4 hover:text-[#0b0b0b] hover:underline dark:hover:text-[#f2f2f2]`}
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
                        className={`absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[4px] ${MUTE} transition hover:bg-[#f3f3f1] hover:text-[#0b0b0b] dark:hover:bg-[#171717] dark:hover:text-[#f2f2f2]`}
                      >
                        {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                      </button>
                    }
                  />

                  {error && (
                    <div
                      role="alert"
                      className="rounded-[4px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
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

                <p className={`mt-6 text-center text-[13px] ${MUTE}`}>
                  {mode === 'login' ? 'New to Hydra 24n? ' : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                    className={`font-semibold ${INK} underline-offset-4 hover:underline`}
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
        className={`${TECH} relative mt-8 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.08em] ${MUTE} transition-colors hover:text-[#0b0b0b] dark:hover:text-[#f2f2f2]`}
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Continue shopping
      </Link>
    </div>
  );
};
