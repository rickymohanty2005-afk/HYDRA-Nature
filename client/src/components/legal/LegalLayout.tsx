import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ChevronRight, CalendarDays, Building2, Mail, MessageCircle, ArrowUp, Printer, ListOrdered,
  Shield, FileText, Truck, RotateCcw,
} from 'lucide-react';

export const CARE_EMAIL = 'care@hydra24n.com';
export const CARE_PHONE = '+91 81179 69889';
export const WHATSAPP_URL = 'https://wa.me/918117969889';
export const COMPANY = 'Zulynz Beauty Global Private Limited';
export const ADDRESS = 'Ghatikia, Kalinga Nagar, Bhubaneswar, Khorda, Odisha – 751029';

/* Innovation design tokens (day / night) */
const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const INK = 'text-[#0b0b0b] dark:text-[#f2f2f2]';
const MUTE = 'text-[#6b6b6b] dark:text-[#9a9a9a]';
const LINE = 'border-[#e6e6e6] dark:border-[#262626]';
const INKB = 'border-[#0b0b0b] dark:border-[#f2f2f2]';
const BG = 'bg-white dark:bg-[#0b0b0b]';
const SURFACE = 'bg-[#f3f3f1] dark:bg-[#171717]';
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';

export interface LegalSection {
  id: string;
  title: string;
  icon?: React.ReactNode;
  content: React.ReactNode;
}

export interface LegalHighlight {
  icon: React.ReactNode;
  title: string;
  desc: string;
}

interface LegalLayoutProps {
  icon: React.ReactNode;
  title: string;
  intro?: React.ReactNode;
  updated: string;
  highlights?: LegalHighlight[];
  sections: LegalSection[];
}

const POLICIES = [
  { to: '/terms', label: 'Terms & Conditions', icon: FileText },
  { to: '/privacy', label: 'Privacy Policy', icon: Shield },
  { to: '/shipping', label: 'Shipping Policy', icon: Truck },
  { to: '/returns', label: 'Return & Refund', icon: RotateCcw },
];

const scrollToId = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const pad = (n: number) => String(n).padStart(2, '0');

export const LegalLayout: React.FC<LegalLayoutProps> = ({ icon, title, intro, updated, highlights, sections }) => {
  const { pathname } = useLocation();
  const [activeId, setActiveId] = useState(sections[0]?.id);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Highlight the section currently in view in the sidebar
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-170px 0px -65% 0px' }
    );
    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === activeId));
  const progress = ((activeIndex + 1) / sections.length) * 100;

  return (
    <div className={`${DETAIL} ${BG} ${INK} min-h-screen pb-20`}>
      {/* Hero */}
      <section className={`${WRAP} border-b ${LINE} pb-8 pt-10 sm:pb-10 sm:pt-14`}>
        <nav
          className={`${TECH} mb-8 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] ${MUTE} print:hidden`}
          aria-label="Breadcrumb"
        >
          <Link to="/" className={`transition-colors hover:text-[#0b0b0b] dark:hover:text-[#f2f2f2]`}>
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span>Legal</span>
          <ChevronRight className="h-3 w-3" />
          <span className={INK}>{title}</span>
        </nav>

        <div className="grid grid-cols-1 items-end gap-6 min-[768px]:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div
              className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full border ${INKB} ${INK} [&>svg]:h-6 [&>svg]:w-6`}
            >
              {icon}
            </div>
            <div>
              <span className={`${TECH} block text-[11px] font-semibold uppercase tracking-[0.14em] ${MUTE}`}>
                Hydra 24n Professional Beauty · Legal
              </span>
              <h1
                className={`${HEAD} m-0 mt-1.5 text-[clamp(32px,4.4vw,60px)] font-normal uppercase leading-none tracking-[0.01em] [text-wrap:balance]`}
              >
                {title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`${TECH} inline-flex items-center gap-1.5 rounded-full border ${LINE} px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] ${MUTE}`}
            >
              <CalendarDays className="h-3.5 w-3.5" /> Updated {updated}
            </span>
            <span
              className={`${TECH} inline-flex items-center gap-1.5 rounded-full border ${LINE} px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] ${MUTE}`}
            >
              <Building2 className="h-3.5 w-3.5" /> {COMPANY}
            </span>
          </div>
        </div>

        {intro && (
          <p className={`mt-6 max-w-[64ch] text-[clamp(16px,1.35vw,19px)] leading-[1.55] ${MUTE}`}>{intro}</p>
        )}
      </section>

      {/* Policy switcher */}
      <div className={`${WRAP} mt-7 print:hidden`}>
        <div className={`flex gap-2 overflow-x-auto border-b ${LINE} pb-6`}>
          {POLICIES.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `${TECH} min-w-max inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                  isActive
                    ? `${INKB} bg-[#0b0b0b] text-white dark:bg-[#f2f2f2] dark:text-[#0b0b0b]`
                    : `${LINE} ${BG} ${MUTE} hover:border-[#0b0b0b] hover:text-[#0b0b0b] dark:hover:border-[#f2f2f2] dark:hover:text-[#f2f2f2]`
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          ))}
        </div>
      </div>

      {/* Highlights */}
      {highlights && (
        <div className={`${WRAP} mt-8`}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {highlights.map(({ icon: hIcon, title: hTitle, desc }) => (
              <div
                key={hTitle}
                className={`flex items-center gap-4 rounded-[4px] border ${LINE} ${SURFACE} p-5`}
              >
                <div
                  className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border ${INKB} ${BG} ${INK} [&>svg]:h-5 [&>svg]:w-5`}
                >
                  {hIcon}
                </div>
                <div>
                  <p className={`${HEAD} text-[17px] font-normal uppercase leading-tight ${INK}`}>{hTitle}</p>
                  <p className={`mt-1 text-xs ${MUTE}`}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Body */}
      <div className={`${WRAP} mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12`}>
        {/* Sidebar */}
        <aside className="hidden lg:block print:hidden">
          <div className="sticky top-28 space-y-5">
            <div className={`rounded-[4px] border ${LINE} ${BG} p-5`}>
              <p
                className={`${TECH} mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${MUTE}`}
              >
                <ListOrdered className="h-3.5 w-3.5" /> On this page
              </p>
              <div className="mb-4 h-[2px] overflow-hidden bg-[#e6e6e6] dark:bg-[#262626]">
                <div
                  className="h-full bg-[#0b0b0b] transition-all duration-300 dark:bg-[#f2f2f2]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <ol className="max-h-[calc(100vh-24rem)] space-y-0.5 overflow-y-auto pr-1">
                {sections.map(({ id, title: sTitle }, i) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => scrollToId(id)}
                      className={`flex w-full gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs transition-colors ${
                        activeId === id
                          ? `${SURFACE} border-l-2 ${INKB} font-semibold ${INK}`
                          : `${MUTE} hover:bg-[#f3f3f1] hover:text-[#0b0b0b] dark:hover:bg-[#171717] dark:hover:text-[#f2f2f2]`
                      }`}
                    >
                      <span className={`${TECH} text-[11px] ${activeId === id ? INK : MUTE}`}>{pad(i + 1)}</span>
                      <span>{sTitle}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-[4px] border border-[#0b0b0b] bg-[#0b0b0b] p-5 text-white dark:border-[#262626] dark:bg-[#171717]">
              <p className={`${HEAD} mb-1 text-xl uppercase`}>Need help?</p>
              <p className="mb-4 text-xs text-white/70">Our care team is happy to assist with any questions.</p>
              <div className={`${TECH} space-y-2.5 text-xs tracking-[0.04em]`}>
                <a
                  href={`mailto:${CARE_EMAIL}`}
                  className="flex items-center gap-2 text-white/90 transition-colors hover:text-white"
                >
                  <Mail className="h-3.5 w-3.5" /> {CARE_EMAIL}
                </a>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-white/90 transition-colors hover:text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> {CARE_PHONE}
                </a>
              </div>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 space-y-6">
          {/* Mobile table of contents */}
          <details className={`group rounded-[4px] border ${LINE} ${BG} lg:hidden print:hidden`}>
            <summary
              className={`${TECH} flex cursor-pointer list-none items-center justify-between px-5 py-4 text-xs font-semibold uppercase tracking-[0.1em] ${INK}`}
            >
              <span className="flex items-center gap-2">
                <ListOrdered className="h-4 w-4" /> Jump to section
              </span>
              <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" />
            </summary>
            <ol className={`space-y-0.5 border-t ${LINE} px-3 py-3`}>
              {sections.map(({ id, title: sTitle }, i) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => scrollToId(id)}
                    className={`w-full rounded-[4px] px-3 py-2 text-left text-xs ${MUTE} hover:bg-[#f3f3f1] hover:text-[#0b0b0b] dark:hover:bg-[#171717] dark:hover:text-[#f2f2f2]`}
                  >
                    <span className={`${TECH} mr-2 font-semibold ${INK}`}>{pad(i + 1)}</span>
                    {sTitle}
                  </button>
                </li>
              ))}
            </ol>
          </details>

          {sections.map(({ id, title: sTitle, icon: sIcon, content }, i) => (
            <section
              key={id}
              id={id}
              className={`scroll-mt-28 rounded-[4px] border ${LINE} ${BG} p-6 transition-colors hover:border-[#0b0b0b]/40 dark:hover:border-[#f2f2f2]/40 sm:p-8`}
            >
              <div className={`mb-5 flex items-start gap-4 border-b ${LINE} pb-4`}>
                <span
                  className={`${TECH} flex h-9 min-w-[2.5rem] flex-shrink-0 items-center justify-center rounded-full border ${INKB} text-xs font-semibold tracking-[0.08em] ${INK}`}
                >
                  {pad(i + 1)}
                </span>
                <div className="flex-1 pt-0.5">
                  <span className={`${TECH} block text-[10px] font-medium uppercase tracking-[0.14em] ${MUTE}`}>
                    Section {pad(i + 1)} / {pad(sections.length)}
                  </span>
                  <h2 className={`${HEAD} mt-0.5 text-xl font-normal uppercase leading-snug sm:text-2xl ${INK}`}>
                    {sTitle}
                  </h2>
                </div>
                {sIcon && <span className={`hidden pt-1.5 sm:block ${MUTE} [&>svg]:h-5 [&>svg]:w-5`}>{sIcon}</span>}
              </div>
              <div className={`space-y-4 text-sm leading-[1.65] ${MUTE} sm:pl-[3.5rem]`}>{content}</div>
            </section>
          ))}

          {/* Contact band */}
          <div className="relative overflow-hidden rounded-[4px] border border-[#0b0b0b] bg-[#0b0b0b] p-8 text-white dark:border-[#262626] dark:bg-[#171717] sm:p-10">
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className={`${HEAD} mb-1 text-2xl uppercase sm:text-3xl`}>Questions about this policy?</p>
                <p className="text-sm text-white/70">Write to us or message us on WhatsApp — we're here to help.</p>
              </div>
              <div className={`${TECH} flex flex-wrap gap-3 print:hidden`}>
                <a
                  href={`mailto:${CARE_EMAIL}`}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-white bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#0b0b0b] transition-colors hover:bg-transparent hover:text-white"
                >
                  <Mail className="h-3.5 w-3.5" /> Email us
                </a>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-white/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:border-white hover:bg-white/10"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-white/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:border-white hover:bg-white/10"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Back to top */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        className={`fixed bottom-6 right-6 z-30 flex h-11 w-11 items-center justify-center rounded-full border ${INKB} bg-[#0b0b0b] text-white shadow-lg transition-all hover:bg-white hover:text-[#0b0b0b] dark:bg-[#f2f2f2] dark:text-[#0b0b0b] dark:hover:bg-[#0b0b0b] dark:hover:text-[#f2f2f2] print:hidden ${
          showTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </div>
  );
};

/* ---------- Content building blocks ---------- */

export const Callout: React.FC<{ children: React.ReactNode; tone?: 'gold' | 'sage' }> = ({ children, tone = 'gold' }) => (
  <div
    className={`border-t-2 ${INKB} ${
      tone === 'sage' ? SURFACE : 'bg-[#fafafa] dark:bg-[#141414]'
    } rounded-b-[4px] p-4 text-sm ${INK}`}
  >
    {children}
  </div>
);

export const CheckList: React.FC<{ items: React.ReactNode[]; variant?: 'yes' | 'no' }> = ({ items, variant = 'yes' }) => (
  <ul className="space-y-2.5">
    {items.map((item, i) => (
      <li key={i} className="flex items-start gap-3">
        <span
          className={`${TECH} mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
            variant === 'yes'
              ? `border ${INKB} ${INK}`
              : 'border border-red-300 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400'
          }`}
        >
          {variant === 'yes' ? '✓' : '✕'}
        </span>
        <span className={MUTE}>{item}</span>
      </li>
    ))}
  </ul>
);

export const BulletList: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="space-y-2">
    {items.map((item, i) => (
      <li key={i} className={`flex items-start gap-3 ${MUTE}`}>
        <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#0b0b0b] dark:bg-[#f2f2f2]" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export const Panel: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className={`rounded-[4px] border ${LINE} ${SURFACE} p-5`}>
    {title && (
      <p className={`${TECH} mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] ${INK}`}>{title}</p>
    )}
    {children}
  </div>
);

export const Clause: React.FC<{ n: string; title?: string; children: React.ReactNode }> = ({ n, title, children }) => (
  <div className="flex gap-4">
    <span
      className={`${TECH} h-fit min-w-[2.75rem] flex-shrink-0 rounded-[4px] border ${LINE} ${SURFACE} px-2 py-0.5 text-center text-xs font-semibold ${INK}`}
    >
      {n}
    </span>
    <div className="flex-1">
      {title && <strong className={INK}>{title}. </strong>}
      {children}
    </div>
  </div>
);

export const InfoTable: React.FC<{ rows: [React.ReactNode, React.ReactNode][]; head?: [string, string] }> = ({ rows, head }) => (
  <div className={`overflow-x-auto rounded-[4px] border ${LINE}`}>
    <table className="w-full text-xs">
      {head && (
        <thead className={`${TECH} border-b ${LINE} ${SURFACE} uppercase tracking-[0.08em] ${INK}`}>
          <tr>
            <th className="px-4 py-3 text-left font-semibold">{head[0]}</th>
            <th className="px-4 py-3 text-left font-semibold">{head[1]}</th>
          </tr>
        </thead>
      )}
      <tbody className="divide-y divide-[#e6e6e6] dark:divide-[#262626]">
        {rows.map(([label, value], i) => (
          <tr key={i} className={`${BG} transition-colors hover:bg-[#f3f3f1] dark:hover:bg-[#171717]`}>
            <td className={`px-4 py-3 font-semibold ${INK} ${head ? '' : `${SURFACE} w-1/3`}`}>{label}</td>
            <td className={`px-4 py-3 ${MUTE}`}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const EmailLink: React.FC<{ email?: string }> = ({ email = CARE_EMAIL }) => (
  <a
    href={`mailto:${email}`}
    className={`font-medium ${INK} underline decoration-[#0b0b0b]/40 underline-offset-4 transition-colors hover:decoration-[#0b0b0b] dark:decoration-[#f2f2f2]/40 dark:hover:decoration-[#f2f2f2]`}
  >
    {email}
  </a>
);

export const PhoneLink: React.FC = () => (
  <a
    href={WHATSAPP_URL}
    target="_blank"
    rel="noopener noreferrer"
    className={`font-medium ${INK} underline decoration-[#0b0b0b]/40 underline-offset-4 transition-colors hover:decoration-[#0b0b0b] dark:decoration-[#f2f2f2]/40 dark:hover:decoration-[#f2f2f2]`}
  >
    {CARE_PHONE}
  </a>
);

export const ContactCard: React.FC<{ showAddress?: boolean; subtitle?: string }> = ({ showAddress = true, subtitle }) => (
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
    <div className={`sm:col-span-2 rounded-[4px] border ${LINE} ${SURFACE} p-5`}>
      <p className={`${HEAD} text-base uppercase ${INK}`}>{COMPANY}</p>
      {subtitle && <p className={`mt-0.5 text-xs ${MUTE}`}>{subtitle}</p>}
      {showAddress && <p className={`mt-1 text-xs ${MUTE}`}>{ADDRESS}</p>}
    </div>
    <a
      href={`mailto:${CARE_EMAIL}`}
      className={`flex items-center gap-3 rounded-[4px] border ${LINE} ${BG} p-4 transition-colors hover:border-[#0b0b0b] dark:hover:border-[#f2f2f2]`}
    >
      <Mail className={`h-4 w-4 ${INK}`} />
      <span>
        <span className={`${TECH} block text-[10px] uppercase tracking-[0.12em] ${MUTE}`}>Email</span>
        <span className={`font-medium ${INK}`}>{CARE_EMAIL}</span>
      </span>
    </a>
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center gap-3 rounded-[4px] border ${LINE} ${BG} p-4 transition-colors hover:border-[#0b0b0b] dark:hover:border-[#f2f2f2]`}
    >
      <MessageCircle className={`h-4 w-4 ${INK}`} />
      <span>
        <span className={`${TECH} block text-[10px] uppercase tracking-[0.12em] ${MUTE}`}>Phone / WhatsApp</span>
        <span className={`font-medium ${INK}`}>{CARE_PHONE}</span>
      </span>
    </a>
    <a
      href="https://www.hydra24n.com"
      className={`${TECH} sm:col-span-2 text-xs uppercase tracking-[0.08em] ${MUTE} hover:text-[#0b0b0b] dark:hover:text-[#f2f2f2]`}
    >
      www.hydra24n.com
    </a>
  </div>
);
