import React from 'react';
import { Link } from 'react-router-dom';

/*
  Hydra 24n footer, laid out like the website prototype's footer (Dec 17 version).

  Desktop (761px and wider):
  - The top row spans the full page width (same side padding as the header).
  - Left: the Shipping / We accept block, mirrored so it faces the centre: truck icon to the
    right of "Shipping", all text right-aligned, payment tiles in ONE row packed to the right,
    order Razorpay, Google Pay, Visa, Maestro, PhonePe.
  - Centre: round social icons, stacked, nudged 12px left to line up with the logo's wave mark.
  - Right: Dedicated support, Get in touch and Careers, against the right edge.
  - The two side blocks are sized (left min(100% - 24px, 520px), right min(100%, 544px)) so the
    gap on each side of the social icons is the same.
  - The logo, motto and policies row keep a 1216px width, centred.

  Phone (up to 760px): three narrow columns side by side, icons above the headings, payment
  tiles stacked in the original order (Google Pay last), right column right-aligned.

  Light and dark use Tailwind's dark: classes.
*/

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const BODY = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const COL_TITLE = `${HEAD} block text-[20px] font-normal uppercase leading-[1.1] tracking-[0.02em] max-[760px]:text-[15px]`;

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
  { href: 'https://linkedin.com', label: 'LinkedIn', icon: 'linkedin' }, // PLACEHOLDER: add the Hydra 24n LinkedIn page link
  { href: '#', label: 'X', icon: 'x' }, // PLACEHOLDER: add the Hydra 24n X (Twitter) profile link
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
  <span className="grid h-[42px] w-[42px] flex-none place-items-center rounded-full bg-[#0b0b0b] text-white dark:bg-[#f2f2f2] dark:text-[#0b0b0b] max-[760px]:h-[34px] max-[760px]:w-[34px]">
    <Icon className="h-[18px] w-[18px] max-[760px]:h-[15px] max-[760px]:w-[15px]">{ICONS[icon]}</Icon>
  </span>
);

/*
  right:  right-aligned on phone (the support column).
  mirror: icon on the right of the text on desktop (the shipping column).
*/
const Heading: React.FC<{ icon: keyof typeof ICONS; title: string; subtitle: string; right?: boolean; mirror?: boolean }> = ({
  icon,
  title,
  subtitle,
  right = false,
  mirror = false,
}) => (
  <div
    className={`mb-[26px] flex items-center gap-3 max-[760px]:mb-5 max-[760px]:flex-col max-[760px]:gap-2 ${
      right ? 'max-[760px]:items-end' : 'max-[760px]:items-start'
    } ${mirror ? 'min-[761px]:flex-row-reverse' : ''}`}
  >
    <IconBadge icon={icon} />
    <div>
      <b className={COL_TITLE}>{title}</b>
      <span className="mt-[3px] block text-[13px] font-medium text-[#6b6b6b] dark:text-[#9a9aa6] max-[760px]:text-[11px]">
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
    className={`flex flex-wrap gap-x-[18px] gap-y-1.5 text-[#6b6b6b] dark:text-[#9a9aa6] max-[760px]:flex-col ${
      right ? 'justify-end text-right max-[760px]:items-end' : ''
    }`}
  >
    {items.map((p) => (
      <Link
        key={p.to}
        to={p.to}
        className="text-inherit no-underline hover:text-[#0b0b0b] hover:underline dark:hover:text-[#f4f4f6]"
      >
        {p.label}
      </Link>
    ))}
  </nav>
);

/* ------------------------------- Footer ------------------------------- */

export const Footer: React.FC = () => {
  return (
    <footer
      className={`${BODY} relative mt-6 border-t border-[#e6e6e6] bg-[#f7f7f5] px-[max(4vw,16px)] pb-[26px] pt-14 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#0a0a0c] dark:text-[#f4f4f6] max-[760px]:px-3.5 max-[760px]:pb-[92px] max-[760px]:pt-9`}
    >
      {/* Phone: 1216px max. Desktop: the top row uses the full width; logo and policies stay at 1216px. */}
      <div className="mx-auto max-w-[1216px] min-[761px]:max-w-none">
        {/* Three columns: shipping and payments | social | support, contact and careers */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-[clamp(18px,5vw,90px)] max-[760px]:gap-3">
          {/* Left: shipping, We accept (mirrored on desktop) */}
          <div className="min-[761px]:w-[min(100%_-_24px,520px)] min-[761px]:justify-self-start min-[761px]:text-right">
            <Heading icon="truck" title="Shipping" subtitle="Across India" mirror />
            <h4 className={`${COL_TITLE} m-0`}>We Accept</h4>
            <small
              className={`${TECH} mb-3.5 mt-1 flex items-center gap-1.5 text-[13px] font-medium text-[#6b6b6b] dark:text-[#9a9aa6] max-[760px]:text-[11px] min-[761px]:flex-row-reverse min-[761px]:justify-start`}
            >
              <Icon className="h-[13px] w-[13px] flex-none" strokeWidth={2}>
                {ICONS.shield}
              </Icon>
              100% secure payments
            </small>
            <div className="flex flex-wrap gap-2.5 max-[760px]:flex-col max-[760px]:gap-2 min-[761px]:justify-end">
              {paymentMethods.map(({ name, image, alt, phoneOrder }) => (
                <span
                  key={name}
                  className={`grid h-[46px] w-[92px] place-items-center overflow-hidden rounded-[9px] border border-[#e6e6e6] bg-white dark:border-white/15 max-[760px]:h-[38px] max-[760px]:w-[76px] ${phoneOrder}`}
                >
                  <img
                    src={image}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                    className="h-7 w-16 object-contain max-[760px]:h-6 max-[760px]:w-[54px]"
                  />
                </span>
              ))}
            </div>
          </div>

          {/* Centre: round social icons, stacked (nudged 12px left on desktop to line up with the logo's wave) */}
          <div className="flex flex-col items-center gap-3.5 min-[761px]:-translate-x-3">
            {socialLinks.map(({ href, label, icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="grid h-[50px] w-[50px] place-items-center rounded-full border border-[#0b0b0b]/[0.16] bg-[#f7f7f5] text-[#0b0b0b] no-underline transition-colors duration-200 hover:bg-[#0b0b0b] hover:text-white dark:border-white/[0.16] dark:bg-[#0a0a0c] dark:text-[#f4f4f6] dark:hover:bg-[#f4f4f6] dark:hover:text-[#0a0a0c] max-[760px]:h-10 max-[760px]:w-10"
              >
                <Icon className="h-[19px] w-[19px] max-[760px]:h-4 max-[760px]:w-4">{ICONS[icon]}</Icon>
              </a>
            ))}
          </div>

          {/* Right: dedicated support, Get in touch, Careers (against the right edge on desktop) */}
          <div className="max-[760px]:text-right min-[761px]:w-[min(100%,544px)] min-[761px]:justify-self-end">
            <Heading icon="headset" title="Dedicated support" subtitle="Help with orders, products and returns" right />
            <h4 className={`${COL_TITLE} m-0 mb-2`}>Get In Touch</h4>
            <dl className="m-0">
              <div className="border-b border-[#e6e6e6] py-3 dark:border-[#26262e]">
                <dt className={`${TECH} text-[13px] font-bold uppercase tracking-[0.04em] max-[760px]:text-[11px]`}>Email</dt>
                <dd className="ml-0 mt-1 text-[14.5px] font-medium leading-[1.5] text-[#3c3c3c] dark:text-[#c8c8d2] max-[760px]:text-[12px]">
                  <a href={`mailto:${EMAIL}`} className="text-inherit no-underline [overflow-wrap:anywhere] hover:underline">
                    {EMAIL}
                  </a>
                </dd>
              </div>
              {offices.map((o) => (
                <div key={o.label} className="border-b border-[#e6e6e6] py-3 dark:border-[#26262e]">
                  <dt className={`${TECH} text-[13px] font-bold uppercase tracking-[0.04em] max-[760px]:text-[11px]`}>{o.label}</dt>
                  <dd className="ml-0 mt-1 text-[14.5px] font-medium leading-[1.5] text-[#3c3c3c] dark:text-[#c8c8d2] max-[760px]:text-[12px]">
                    {o.address}
                  </dd>
                </div>
              ))}
            </dl>
            <Link
              to="/career"
              className={`${HEAD} mt-[18px] inline-flex items-center gap-2.5 border-b border-[#0b0b0b] pb-1 text-[20px] uppercase leading-[1.1] tracking-[0.02em] text-inherit no-underline dark:border-[#f4f4f6] max-[760px]:text-[15px]`}
            >
              Careers
              <Icon className="h-[15px] w-[15px]" strokeWidth={1.8}>
                {ICONS.arrow}
              </Icon>
            </Link>
          </div>
        </div>

        {/* Logo and motto (1216px wide, centred) */}
        <div className="mx-auto mt-11 flex max-w-[1216px] flex-col items-center border-t border-[#e6e6e6] pt-10 text-center dark:border-[#26262e] max-[760px]:mt-[30px] max-[760px]:pt-[30px]">
          <Link to="/" aria-label="Hydra 24n home" className="inline-flex">
            <img
              src="/images/home/Logo.png"
              alt="Hydra 24n Professional Beauty"
              loading="lazy"
              decoding="async"
              className="h-[115px] w-[200px] object-contain [filter:brightness(0)] dark:[filter:brightness(0)_invert(1)] max-[760px]:h-[86px] max-[760px]:w-[150px]"
            />
          </Link>
          <p className="m-0 mt-[18px] max-w-[46ch] text-[15.5px] font-medium leading-[1.55] text-[#3c3c3c] dark:text-[#c8c8d2] max-[760px]:text-[14px]">
            We don't just manufacture products, we create confidence and serve solutions through innovation, care,
            quality, and excellence in every drop
          </p>
        </div>

        {/* Policies, with the copyright in the middle (below them on phone), 1216px wide */}
        <div className="mx-auto mt-[34px] grid max-w-[1216px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-5 gap-y-2.5 border-t border-[#e6e6e6] pt-[18px] text-[13px] font-medium dark:border-[#26262e] max-[760px]:grid-cols-2 max-[760px]:text-[12px]">
          <PolicyLinks items={policiesLeft} label="Policies" />
          <span
            className={`${TECH} text-center text-[12px] text-[#6b6b6b] dark:text-[#9a9aa6] max-[760px]:col-span-2 max-[760px]:row-start-2`}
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
