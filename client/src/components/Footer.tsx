import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';



const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const BODY = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const COL_TITLE = `${HEAD} block text-[17px] font-normal uppercase leading-[1.15] tracking-[0.04em] max-[760px]:text-[13px]`;

/* Line icons from the prototype (24 x 24, drawn with currentColor) */
const Icon: React.FC<{ children: React.ReactNode; className?: string; strokeWidth?: number }> = ({
  children,
  className = '',
  strokeWidth = 1.6,
}) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {children}
  </svg>
);

const ICONS = {
  truck: (
    <>
      <path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7z" />
      <circle cx="6.5" cy="17" r="1.8" />
      <circle cx="16.5" cy="17" r="1.8" />
    </>
  ),
  shield: <path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z" />,
  headset: (
    <>
      <path d="M4 14v-2a8 8 0 0116 0v2" />
      <rect x="3" y="13.5" width="4" height="6" rx="1.5" />
      <rect x="17" y="13.5" width="4" height="6" rx="1.5" />
    </>
  ),
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <path d="M16.8 7.2v.1" />
    </>
  ),
  linkedin: <path d="M6 10v8M6 6.5v.2M10.5 18v-8M10.5 13.5c0-2 1.3-3.6 3.3-3.6s3.2 1.4 3.2 3.6V18" />,
  x: (
    <>
      <path d="M4.5 4.5h4.2l10.8 15h-4.2z" />
      <path d="M19 4.5l-6 6.6M11 13.1l-6 6.4" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M4.3 19.7l1.2-3.7a8 8 0 113 3z" />
      <path d="M9.3 8.4c-.4 2.9 2.4 5.9 5.4 6.2l.9-1.3-1.7-.9-.8.7c-1-.4-1.9-1.3-2.3-2.3l.7-.8-.8-1.7z" />
    </>
  ),
  arrow: <path d="M5 12h13M13 7l5 5-5 5" />,
};

/* ------------------------------ Content ------------------------------ */

const socialLinks: { href: string; label: string; icon: keyof typeof ICONS }[] = [
  { href: 'https://www.instagram.com/hydra24n?xtok=ZDB5MHNxZm9pdmEz', label: 'Instagram', icon: 'instagram' },
  { href: 'https://www.linkedin.com/company/hydra24n/', label: 'LinkedIn', icon: 'linkedin' }, // PLACEHOLDER: add the Hydra 24n LinkedIn page link
  { href: 'https://x.com/HYDRA24n', label: 'X', icon: 'x' }, // PLACEHOLDER: add the Hydra 24n X (Twitter) profile link
  { href: 'https://wa.me/918117969889', label: 'WhatsApp', icon: 'whatsapp' },
];

const EMAIL = 'care@hydra24n.com';

const offices = [
  {
    label: 'Corporate office',
    address: 'Shop no 3, Sector - 30E, Near Gazania Banquet, Rohtak, HR - 124001 (India)',
  },
  {
    label: 'Branch office',
    address: 'Plot no. 4270, Ghatikia, Kalinga nagar, Khorda, Odisha - 751029',
  },
];

/*
  Listed in the desktop order (Google Pay right beside Razorpay).
  phoneOrder puts them back in the original order on phone: Razorpay, Visa, Maestro, PhonePe, Google Pay.
  (Full class names are written out so Tailwind keeps them.)
*/
const paymentMethods = [
  { name: 'Razorpay', image: '/images/payments/razorpay.png', alt: 'Razorpay', phoneOrder: 'max-[760px]:order-1' },
  { name: 'Google Pay', image: '/images/payments/gpay.png', alt: 'Google Pay', phoneOrder: 'max-[760px]:order-5' },
  { name: 'VISA', image: '/images/payments/visa.png', alt: 'Visa', phoneOrder: 'max-[760px]:order-2' },
  { name: 'Maestro', image: '/images/payments/maestro.png', alt: 'Maestro', phoneOrder: 'max-[760px]:order-3' },
  { name: 'PhonePe', image: '/images/payments/phonepe.png', alt: 'PhonePe', phoneOrder: 'max-[760px]:order-4' },
];

const policiesLeft = [
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/shipping', label: 'Shipping Policy' },
];
const policiesRight = [
  { to: '/returns', label: 'Return and Refund Policy' },
  { to: '/terms', label: 'Terms and Conditions' },
];

/* ------------------------------ Pieces ------------------------------ */

const IconBadge: React.FC<{ icon: keyof typeof ICONS }> = ({ icon }) => (
  <span className="grid h-9 w-9 flex-none place-items-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur-sm max-[760px]:h-[30px] max-[760px]:w-[30px]">
    <Icon className="h-[16px] w-[16px] max-[760px]:h-[13px] max-[760px]:w-[13px]">{ICONS[icon]}</Icon>
  </span>
);

/*
  right:  right-aligned on phone (the support column).
  mirror: icon on the right of the text on desktop (the shipping column).
*/
const Heading: React.FC<{ icon: keyof typeof ICONS; title: string; subtitle: string; mirror?: boolean }> = ({
  icon,
  title,
  subtitle,
  mirror = false,
}) => (
  <div
    className={`mb-4 flex items-center gap-2.5 max-[760px]:mb-3 max-[760px]:flex-col max-[760px]:items-center max-[760px]:gap-1.5 ${
      mirror ? 'min-[761px]:flex-row-reverse' : ''
    }`}
  >
    <IconBadge icon={icon} />
    <div>
      <b className={COL_TITLE}>{title}</b>
      <span className="mt-0.5 block text-[12px] font-medium text-white/80 max-[760px]:text-[10.5px]">
        {subtitle}
      </span>
    </div>
  </div>
);

const PolicyLinks: React.FC<{ items: { to: string; label: string }[]; label: string; right?: boolean }> = ({
  items,
  label,
  right = false,
}) => (
  <nav
    aria-label={label}
    className={`flex flex-wrap gap-x-4 gap-y-1 text-white/80 max-[760px]:flex-col ${
      right ? 'justify-end text-right max-[760px]:items-end' : ''
    }`}
  >
    {items.map((p) => (
      <Link
        key={p.to}
        to={p.to}
        className="text-inherit no-underline transition-colors hover:text-white hover:underline"
      >
        {p.label}
      </Link>
    ))}
  </nav>
);

/* ------------------------------- Footer ------------------------------- */

export const Footer: React.FC = () => {
  const footerRef = useRef<HTMLElement | null>(null);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const saveData =
      typeof navigator !== 'undefined' &&
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

    if (prefersReducedMotion || saveData) return;

    const el = footerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldLoadVideo(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadVideo(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <footer
      ref={footerRef}
      className={`${BODY} relative isolate mt-6 overflow-hidden border-t border-white/20 bg-[#031629] px-[max(4vw,16px)] pb-5 pt-9 text-white max-[760px]:px-3.5 max-[760px]:pb-20 max-[760px]:pt-7`}
    >
      {/* Full-bleed fitted background video (lazy-loaded only when footer enters viewport) */}
      <video
        src={shouldLoadVideo ? '/images/video/footer.mp4' : undefined}
        autoPlay={shouldLoadVideo}
        loop
        muted
        playsInline
        preload={shouldLoadVideo ? 'metadata' : 'none'}
        poster="/images/video/footer-poster.webp"
        disablePictureInPicture
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 h-full w-full select-none object-cover object-center"
      />
      {/* Subtle transparent tint so the water texture shines through while keeping all text crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#031629]/35 via-[#031629]/25 to-[#02101f]/50 dark:from-[#020d1a]/45 dark:via-[#020d1a]/35 dark:to-[#010913]/60"
      />

      {/* Unified container width so all three bands align cleanly on left, center, and right axes */}
      <div className="relative z-10 mx-auto max-w-[1216px] [text-shadow:0_1px_6px_rgba(2,14,28,0.45)]">
        {/* Three columns: shipping and payments | social | support, contact and careers */}
        <div className="flex flex-col items-center gap-8 min-[761px]:grid min-[761px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] min-[761px]:items-start min-[761px]:gap-x-[clamp(20px,4.5vw,64px)]">
          {/* Left: shipping, We accept (mirrored on desktop) */}
          <div className="w-full max-[760px]:order-1 max-[760px]:text-center min-[761px]:max-w-[490px] min-[761px]:justify-self-end min-[761px]:text-right">
            <Heading icon="truck" title="Shipping" subtitle="Across India" mirror />
            <h4 className={`${COL_TITLE} m-0`}>We Accept</h4>
            <small
              className={`${TECH} mb-3 mt-1 flex items-center gap-1.5 text-[12px] font-medium text-white/80 max-[760px]:justify-center max-[760px]:text-[10.5px] min-[761px]:flex-row-reverse min-[761px]:justify-start`}
            >
              <Icon className="h-[12px] w-[12px] flex-none" strokeWidth={2}>
                {ICONS.shield}
              </Icon>
              100% secure payments
            </small>
            <div className="flex flex-wrap gap-2 max-[760px]:mx-auto max-[760px]:max-w-[228px] max-[760px]:justify-center min-[761px]:justify-end">
              {paymentMethods.map(({ name, image, alt, phoneOrder }) => (
                <span
                  key={name}
                  className={`grid h-[38px] w-[78px] place-items-center overflow-hidden rounded-[8px] border border-white/30 bg-white/90 shadow-sm backdrop-blur-sm max-[760px]:h-[32px] max-[760px]:w-[68px] ${phoneOrder}`}
                >
                  <img
                    src={image}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                    className="h-6 w-14 object-contain max-[760px]:h-5 max-[760px]:w-[48px]"
                  />
                </span>
              ))}
            </div>
          </div>

          {/* Centre: round social icons, dead-centred to align with logo and copyright */}
          <div className="flex items-center justify-center gap-2.5 max-[760px]:order-3 min-[761px]:flex-col min-[761px]:self-center">
            {socialLinks.map(({ href, label, icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="grid h-[42px] w-[42px] place-items-center rounded-full border border-white/30 bg-white/10 text-white no-underline backdrop-blur-sm transition-colors duration-200 hover:border-white hover:bg-white hover:text-[#06243d] max-[760px]:h-9 max-[760px]:w-9"
              >
                <Icon className="h-[17px] w-[17px] max-[760px]:h-3.5 max-[760px]:w-3.5">{ICONS[icon]}</Icon>
              </a>
            ))}
          </div>

          {/* Right: dedicated support, Get in touch, Careers */}
          <div className="w-full max-[760px]:order-2 max-[760px]:text-center min-[761px]:max-w-[490px] min-[761px]:justify-self-start">
            <Heading icon="headset" title="Dedicated support" subtitle="Help with orders, products and returns" />
            <h4 className={`${COL_TITLE} m-0 mb-1.5`}>Get In Touch</h4>
            <dl className="m-0">
              <div className="border-b border-white/20 py-2">
                <dt className={`${TECH} text-[11.5px] font-bold uppercase tracking-[0.06em] text-white max-[760px]:text-[10px]`}>Email</dt>
                <dd className="ml-0 mt-0.5 text-[13px] font-medium leading-[1.45] text-white/90 max-[760px]:text-[11px]">
                  <a href={`mailto:${EMAIL}`} className="text-inherit no-underline [overflow-wrap:anywhere] hover:text-white hover:underline">
                    {EMAIL}
                  </a>
                </dd>
              </div>
              {offices.map((o) => (
                <div key={o.label} className="border-b border-white/20 py-2">
                  <dt className={`${TECH} text-[11.5px] font-bold uppercase tracking-[0.06em] text-white max-[760px]:text-[10px]`}>{o.label}</dt>
                  <dd className="ml-0 mt-0.5 text-[13px] font-medium leading-[1.45] text-white/90 max-[760px]:text-[11px]">
                    {o.address}
                  </dd>
                </div>
              ))}
            </dl>
            <Link
              to="/career"
              className={`${HEAD} mt-3 inline-flex items-center gap-2 border-b border-white/80 pb-0.5 text-[16px] uppercase leading-[1.15] tracking-[0.04em] text-white no-underline transition-colors hover:border-white max-[760px]:text-[13px]`}
            >
              Careers
              <Icon className="h-[14px] w-[14px]" strokeWidth={1.8}>
                {ICONS.arrow}
              </Icon>
            </Link>
          </div>
        </div>

        {/* Logo and motto (centred) */}
        <div className="mt-6 flex flex-col items-center border-t border-white/20 pt-6 text-center max-[760px]:mt-5 max-[760px]:pt-5">
          <Link to="/" aria-label="Hydra 24n home" className="inline-flex">
            <img
              src="/images/home/Logo.png"
              alt="Hydra 24n Professional Beauty"
              loading="lazy"
              decoding="async"
              className="h-[78px] w-[150px] object-contain [filter:brightness(0)_invert(1)_drop-shadow(0_2px_10px_rgba(0,0,0,0.35))] max-[760px]:h-[64px] max-[760px]:w-[124px]"
            />
          </Link>
          <p className="m-0 mt-3 max-w-[52ch] text-[13.5px] font-medium leading-[1.5] text-white/90 max-[760px]:text-[12px]">
            We don't just manufacture products, we create confidence and serve solutions through innovation, care,
            quality, and excellence in every drop
          </p>
        </div>

        {/* Policies, with the copyright in the middle (below them on phone) */}
        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-5 gap-y-2 border-t border-white/20 pt-4 text-[12px] font-medium max-[760px]:mt-4 max-[760px]:grid-cols-2 max-[760px]:pt-3.5 max-[760px]:text-[11px]">
          <PolicyLinks items={policiesLeft} label="Policies" />
          <span
            className={`${TECH} text-center text-[11.5px] text-white/75 max-[760px]:col-span-2 max-[760px]:row-start-2 max-[760px]:text-[10.5px]`}
          >
            © {new Date().getFullYear()} HYDRA24n. All rights reserved.
          </span>
          <PolicyLinks items={policiesRight} label="More policies" right />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
