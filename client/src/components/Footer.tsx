import React from 'react';
import { Link } from 'react-router-dom';

/* ------------------------------------------------------------------
   Hydra 24n footer, matched to the website prototype:
   light grey background with soft dark blur blobs, frosted white
   panels, black text.
     [ 4 trust cards ]
     [ Careers ] [ Logo + about + socials ] [ Get in touch ]
     [ We accept + payment logos ]
     © line                                   policy links
   No phone numbers anywhere on the site: email and offices only.
   Needs Tailwind 3.2+ (uses min-[…] variants).
------------------------------------------------------------------- */

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const BODY = "font-['Plus_Jakarta_Sans',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const GLASS =
  'rounded-2xl border border-[#0b0b0b]/10 bg-white/[0.55] shadow-[0_14px_34px_rgba(0,0,0,0.05)] backdrop-blur-[22px] backdrop-saturate-[1.2] dark:border-[#e8edea]/10 dark:bg-[#16201b]/75 dark:shadow-[0_14px_34px_rgba(0,0,0,0.35)]';
const CARD_TITLE = `${HEAD} m-0 mb-5 text-[24px] font-normal uppercase leading-[1.1] tracking-[0.02em]`;

/* Line icons from the prototype (24 × 24, drawn with currentColor) */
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
  shield: (
    <>
      <path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  headset: (
    <>
      <path d="M4 14v-2a8 8 0 0116 0v2" />
      <rect x="3" y="13.5" width="4" height="6" rx="1.5" />
      <rect x="17" y="13.5" width="4" height="6" rx="1.5" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.2l2.4 2.4 4.6-4.8" />
    </>
  ),
  linkedin: <path d="M6 10v8M6 6.5v.2M10.5 18v-8M10.5 13.5c0-2 1.3-3.6 3.3-3.6s3.2 1.4 3.2 3.6V18" />,
  facebook: <path d="M14.5 4.5h-1.8A3.2 3.2 0 009.5 7.7V20M7.5 11h6.5" />,
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <path d="M16.8 7.2v.1" />
    </>
  ),
  youtube: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="3.5" />
      <path d="M10.5 9.6v4.8l4-2.4z" />
    </>
  ),
};

/* ------------------------------ Content ------------------------------ */

const trustItems: { icon: keyof typeof ICONS; title: string; subtitle: string }[] = [
  { icon: 'truck', title: 'Shipping across', subtitle: 'India' },
  { icon: 'shield', title: '100% secure', subtitle: 'Checkout' },
  { icon: 'headset', title: 'Dedicated', subtitle: 'Customer support' },
  { icon: 'check', title: 'Genuine', subtitle: 'Verified reviews' },
];

const socialLinks: { href: string; label: string; icon: keyof typeof ICONS }[] = [
  { href: 'https://linkedin.com', label: 'LinkedIn', icon: 'linkedin' },
  { href: 'https://share.google/EVvTaNy0JJHQrcBSc', label: 'Facebook', icon: 'facebook' },
  { href: 'https://www.instagram.com/hydra24n?xtok=ZDB5MHNxZm9pdmEz', label: 'Instagram', icon: 'instagram' },
  { href: 'https://youtube.com/@hydra24n?si=JfSpDw6Z4-sw432J', label: 'YouTube', icon: 'youtube' },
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

const paymentMethods = [
  { name: 'Razorpay', image: '/images/payments/razorpay.png', alt: 'Razorpay' },
  { name: 'VISA', image: '/images/payments/visa.png', alt: 'Visa' },
  { name: 'Maestro', image: '/images/payments/maestro.png', alt: 'Maestro' },
  { name: 'PhonePe', image: '/images/payments/phonepe.png', alt: 'PhonePe' },
  { name: 'Google Pay', image: '/images/payments/gpay.png', alt: 'Google Pay' },
];

const policies = [
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/shipping', label: 'Shipping Policy' },
  { to: '/returns', label: 'Return and Refund Policy' },
  { to: '/terms', label: 'Terms and Conditions' },
];

/* ------------------------------- Footer ------------------------------- */

export const Footer: React.FC = () => {
  return (
    <footer
      className={`${BODY} relative isolate overflow-hidden border-t border-[#e6e6e6] bg-[#f7f7f5] px-[max(4vw,16px)] pb-24 pt-11 text-[#0b0b0b] dark:border-[#2a3830] dark:bg-[#0e1512] dark:text-[#e8edea] min-[641px]:pb-[30px]`}
    >
      {/* Soft dark blobs behind the frosted panels */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[10vw] -top-[14vw] -z-10 h-[38vw] w-[38vw] rounded-full bg-[#0b0b0b] opacity-[0.09] blur-[70px] dark:bg-[#85CED1] dark:opacity-[0.07]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[6vw] top-[18%] -z-10 h-[30vw] w-[30vw] rounded-full bg-[#0b0b0b] opacity-[0.07] blur-[70px] dark:bg-[#85CED1] dark:opacity-[0.05]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[16vw] left-[28%] -z-10 h-[26vw] w-[44vw] rounded-full bg-[#0b0b0b] opacity-[0.08] blur-[70px] dark:bg-[#85CED1] dark:opacity-[0.06]"
      />

      <div className="mx-auto max-w-[1216px]">
        {/* Trust cards */}
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 p-0">
          {trustItems.map(({ icon, title, subtitle }) => (
            <li key={title} className={`${GLASS} flex min-h-[78px] items-center gap-3.5 px-[18px] py-4`}>
              <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#0b0b0b] text-white">
                <Icon className="h-[19px] w-[19px]">{ICONS[icon]}</Icon>
              </span>
              <span>
                <b className="block text-[15px] font-bold leading-[1.25] tracking-[-0.01em]">{title}</b>
                <span className="text-[13px] font-medium text-[#6b6b6b]">{subtitle}</span>
              </span>
            </li>
          ))}
        </ul>

        {/* Careers · Brand · Get in touch */}
        <div className="mt-5 grid grid-cols-1 items-stretch gap-5 min-[641px]:grid-cols-2 min-[1001px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1.25fr)]">
          {/* Careers (left) */}
          <div className={`${GLASS} p-6 min-[641px]:p-8`}>
            <h3 className={CARD_TITLE}>Careers</h3>
            <Link
              to="/career"
              className="inline-flex min-h-[46px] items-center gap-2.5 rounded-[10px] bg-[#0b0b0b] px-[22px] py-[13px] text-[14px] font-bold text-white no-underline"
            >
              Apply For Jobs
              <Icon className="h-[15px] w-[15px]" strokeWidth={2}>
                <path d="M5 12h13M13 7l5 5-5 5" />
              </Icon>
            </Link>
            <p className="m-0 mt-[18px] text-[15.5px] font-medium leading-[1.55]">
              Passionate about skincare? Join our growing team and build your future with us.
            </p>
          </div>

          {/* Brand (centre; first on tablet and phone) */}
          <div
            className={`${GLASS} order-first flex flex-col items-center p-6 text-center min-[641px]:col-span-2 min-[641px]:p-8 min-[1001px]:order-none min-[1001px]:col-span-1`}
          >
            <Link to="/" aria-label="Hydra 24n home" className="inline-flex">
              <img
                src="/images/home/Logo.png"
                alt="Hydra 24n Professional Beauty"
                loading="lazy"
                decoding="async"
                className="h-[120px] w-[210px] object-contain [filter:brightness(0)] dark:[filter:brightness(0)_invert(1)]"
              />
            </Link>
            <p className="m-0 mt-[18px] max-w-[34ch] text-[15.5px] font-medium leading-[1.55]">
              We don't just manufacture products, we create confidence and serve solutions through innovation, care,
              quality, and excellence in every drop
            </p>
            <div className="mt-[26px] flex flex-wrap justify-center gap-3">
              {socialLinks.map(({ href, label, icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid h-[46px] w-[46px] place-items-center rounded-full border border-[#0b0b0b]/[0.14] bg-white text-[#0b0b0b] transition-colors duration-200 hover:bg-[#0b0b0b] hover:text-white dark:border-[#e8edea]/15 dark:bg-[#1b2620] dark:text-[#e8edea] dark:hover:bg-[#e8edea] dark:hover:text-[#0e1512]"
                >
                  <Icon className="h-[18px] w-[18px]">{ICONS[icon]}</Icon>
                </a>
              ))}
            </div>
          </div>

          {/* Get in touch (right) */}
          <div className={`${GLASS} p-6 min-[641px]:p-8`}>
            <h3 className={CARD_TITLE}>Get In Touch</h3>
            <dl className="m-0">
              <dt className="text-[14px] font-bold">Email</dt>
              <dd className="mb-[18px] ml-0 mt-1.5 text-[15px] font-medium leading-[1.55] text-[#3c3c3c] dark:text-[#b8c7be]">
                <a
                  href={`mailto:${EMAIL}`}
                  className="border-b border-[#e6e6e6] text-inherit no-underline [overflow-wrap:anywhere] hover:border-[#0b0b0b] dark:border-[#2a3830] dark:hover:border-[#e8edea]"
                >
                  {EMAIL}
                </a>
              </dd>
              {offices.map((o, i) => (
                <React.Fragment key={o.label}>
                  <dt className="text-[14px] font-bold">{o.label}</dt>
                  <dd
                    className={`ml-0 mt-1.5 text-[15px] font-medium leading-[1.55] text-[#3c3c3c] dark:text-[#b8c7be] ${
                      i === offices.length - 1 ? 'mb-0' : 'mb-[18px]'
                    }`}
                  >
                    {o.address}
                  </dd>
                </React.Fragment>
              ))}
            </dl>
          </div>
        </div>

        {/* We accept */}
        <div className={`${GLASS} mt-5 flex flex-wrap items-center gap-7 px-7 py-[22px]`}>
          <div>
            <h4 className={`${HEAD} m-0 text-[20px] font-normal uppercase`}>We Accept</h4>
            <small className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-[#6b6b6b] dark:text-[#9db0a6]">
              <Icon className="h-[13px] w-[13px]" strokeWidth={2}>
                <path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z" />
              </Icon>
              100% secure payments
            </small>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {paymentMethods.map(({ name, image, alt }) => (
              <span
                key={name}
                className="grid h-[46px] w-[92px] place-items-center rounded-[9px] border border-[#e6e6e6] bg-white dark:border-[#2a3830] dark:bg-[#f2f5f3]"
              >
                <img src={image} alt={alt} loading="lazy" decoding="async" className="h-7 w-16 object-contain" />
              </span>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-[26px] flex flex-col items-start gap-x-6 gap-y-3.5 border-t border-[#0b0b0b]/10 pt-[22px] text-[13px] font-medium dark:border-[#e8edea]/10 min-[641px]:flex-row min-[641px]:flex-wrap min-[641px]:items-center min-[641px]:justify-between">
          <p className="m-0">© {new Date().getFullYear()} HYDRA24n. All rights reserved.</p>
          <nav aria-label="Policies" className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 text-[#6b6b6b]">
            {policies.map((p, i) => (
              <React.Fragment key={p.to}>
                {i > 0 && (
                  <i aria-hidden="true" className="not-italic opacity-60">
                    •
                  </i>
                )}
                <Link to={p.to} className="text-inherit no-underline hover:text-[#0b0b0b] hover:underline">
                  {p.label}
                </Link>
              </React.Fragment>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;