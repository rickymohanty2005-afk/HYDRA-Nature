import React, { memo, useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export const NIGHT_INGREDIENTS = ['Retinol', 'Peptides', 'Ceramide', 'Ylang Ylang Oil'];

export const NIGHT_RITUAL = [
  { step: '01', text: 'Cleanse and pat dry.' },
  { step: '02', text: 'Apply a pea-sized amount.' },
  { step: '03', text: 'Start 2–3 nights a week.' },
];


/*
  Banner pictures live in public/images/herosection/, one desktop/mobile pair per banner,
  named by topic:
  - <name>-dekstop.png  the wide photo, used on desktop (768px and wider)
  - <name>-mob.png      the vertical crop, used on phones (below 768px)
  Give a banner its own pictures by changing its src and mobileSrc.
*/
const HERO = '/images/herosection';

const BANNERS = [
  {
    id: 1,
    src: `${HERO}/launching-dekstop.webp`,
    mobileSrc: `${HERO}/launching-mob.webp`,
    alt: 'Hydra 24n launching ceremony',
    caption: 'HYDRA 24n launching ceremony clips',
    linkLabel: 'Shop page',
    link: '/shop',
    focus: '50% 50%',
  },
  {
    id: 2,
    src: `${HERO}/Christmas-dekstop.webp`,
    mobileSrc: `${HERO}/Christmas-mob.webp`,
    alt: 'Hydra 24n Christmas offer, 25% off',
    caption: 'Christmas offer: 25% off',
    linkLabel: 'Shop the offer',
    link: '/shop',
    focus: '50% 50%',
  },
  {
    id: 3,
    src: `${HERO}/upcoming-dekstop.webp`,
    mobileSrc: `${HERO}/upcoming-mob.webp`,
    alt: 'Hydra 24n bestsellers and upcoming products',
    caption: 'Bestsellers and upcoming products',
    linkLabel: 'Shop bestsellers',
    link: '/shop',
    focus: '50% 50%',
  },
  {
    id: 4,
    src: `${HERO}/upcoming2-dekstop.webp`,
    mobileSrc: `${HERO}/upcoming2-mob.webp`,
    alt: 'Hydra 24n upcoming products',
    caption: 'Coming soon to Hydra 24n',
    linkLabel: 'Explore upcoming',
    link: '/shop',
    focus: '50% 50%',
  },
];

export const HomeHeroCarousel: React.FC = memo(() => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const headerMetricsRef = useRef<{ topH: number; scrolledH: number }>({
    topH: typeof window !== 'undefined' ? (window.innerWidth >= 1024 ? 84 : window.innerWidth >= 640 ? 78 : 72) : 84,
    scrolledH: typeof window !== 'undefined' ? (window.innerWidth >= 1024 ? 73 : window.innerWidth >= 640 ? 69 : 65) : 73,
  });

  const measureHeader = useCallback(() => {
    const w = window.innerWidth;
    const header = document.querySelector('header');
    const nav = header?.querySelector('nav');
    const primaryBar = nav?.firstElementChild as HTMLElement | null;
    const borderBottom = nav ? Math.round(parseFloat(getComputedStyle(nav).borderBottomWidth) || 0) : 1;

    const fallbackTop = w >= 1024 ? 84 : w >= 640 ? 78 : 72;
    const fallbackScrolled = (w >= 1024 ? 72 : w >= 640 ? 68 : 64) + 1;
    const shrinkDelta = fallbackTop - (fallbackScrolled - 1);

    const barH = primaryBar ? Math.round(primaryBar.getBoundingClientRect().height) : 0;
    let topH = fallbackTop;
    let scrolledH = fallbackScrolled;

    if (barH > 0) {
      if (window.scrollY <= 20) {
        topH = barH + borderBottom;
        scrolledH = Math.max(40, barH - shrinkDelta) + 1;
      } else {
        scrolledH = barH + borderBottom;
        topH = barH + shrinkDelta;
      }
    }

    headerMetricsRef.current = { topH, scrolledH };
    const rootEl = rootRef.current;
    if (rootEl) {
      rootEl.style.setProperty('--hero-top-h', `${topH}px`);
      rootEl.style.setProperty('--hero-scrolled-h', `${scrolledH}px`);
    }
  }, []);

  useEffect(() => {
    const header = document.querySelector('header');
    const primaryBar = header?.querySelector('nav')?.firstElementChild as HTMLElement | null;

    let rafId = 0;
    const sync = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measureHeader);
    };

    sync();

    const onOrientationChange = () => {
      window.setTimeout(sync, 120);
    };
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.propertyName === 'height') sync();
    };

    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange);
    window.visualViewport?.addEventListener('resize', sync);
    primaryBar?.addEventListener('transitionend', onTransitionEnd);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.visualViewport?.removeEventListener('resize', sync);
      primaryBar?.removeEventListener('transitionend', onTransitionEnd);
    };
  }, [measureHeader]);

  /* next banner; after the last one, the footer */
  const scrollToBanner = useCallback((idx: number) => {
    const target = idx < BANNERS.length ? sectionRefs.current[idx] : document.querySelector('footer');
    if (!target) return;
    if (idx === 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const { scrolledH } = headerMetricsRef.current;
    const targetTop = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - scrolledH));
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  }, []);

  const initialTopH = headerMetricsRef.current.topH;
  const initialScrolledH = headerMetricsRef.current.scrolledH;

  return (
    <div
      ref={rootRef}
      style={
        {
          '--hero-top-h': `${initialTopH}px`,
          '--hero-scrolled-h': `${initialScrolledH}px`,
        } as React.CSSProperties
      }
      className="w-full overflow-x-clip overscroll-x-none bg-white text-[#0b0b0b] dark:bg-[#0a0a0c] dark:text-[#f4f4f6]"
      aria-label="Hydra Skincare featured banners"
    >
      {BANNERS.map((banner, index) => {
        const isFirst = index === 0;
        const isLast = index === BANNERS.length - 1;

        return (
          <section
            key={banner.id}
            id={`home-banner-${banner.id}`}
            ref={(el) => {
              sectionRefs.current[index] = el;
            }}
            style={
              isFirst
                ? { paddingTop: 'var(--hero-top-h)' }
                : {
                    height: 'calc(100dvh - var(--hero-scrolled-h))',
                    scrollMarginTop: 'var(--hero-scrolled-h)',
                  }
            }
            className={`relative flex w-full flex-col overflow-hidden border-b border-[#e6e6e6] bg-white dark:border-[#26262e] dark:bg-[#0a0a0c] ${
              isFirst ? 'h-[100dvh] min-h-[460px]' : 'min-h-[460px]'
            }`}
          >
            {/* Picture: 3:4 on phone; on desktop it fills all the space above the subheading strip */}
            <div className="relative w-full flex-none overflow-hidden bg-[#f3f3f1] dark:bg-[#171717] max-md:aspect-[3/4] max-md:max-h-[max(240px,calc(100dvh-182px))] md:min-h-0 md:flex-1">
              <Link
                to={banner.link}
                className="block h-full w-full focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#0b0b0b]"
                aria-label={`${banner.linkLabel}: ${banner.caption}`}
              >
                <picture className="block h-full w-full">
                  <source media="(max-width: 767px)" srcSet={banner.mobileSrc} />
                  <img
                    src={banner.src}
                    alt={banner.alt}
                    style={{ objectPosition: banner.focus }}
                    className="absolute inset-0 h-full w-full select-none object-cover"
                    loading={isFirst ? 'eager' : 'lazy'}
                    {...({ fetchpriority: isFirst ? 'high' : 'auto' } as React.ImgHTMLAttributes<HTMLImageElement>)}
                    decoding={isFirst ? 'sync' : 'async'}
                    draggable={false}
                  />
                </picture>
              </Link>

              {/* Round down button: next banner (the last one goes to the footer) */}
              <button
                type="button"
                onClick={() => scrollToBanner(index + 1)}
                aria-label={isLast ? 'Continue' : `Scroll to banner ${index + 2}`}
                title={isLast ? 'Continue' : `Next banner (${index + 2}/${BANNERS.length})`}
                className="group absolute bottom-1.5 left-1/2 z-20 flex h-[34px] w-[34px] -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-white/80 bg-black/[0.32] p-0 text-white backdrop-blur-[8px] transition-all duration-300 before:absolute before:-inset-1 before:rounded-full before:border before:border-white/30 before:content-[''] hover:bg-black/45 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:bottom-3 md:h-[38px] md:w-[38px]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[13px] w-[13px] transition-transform duration-300 group-hover:translate-y-0.5 md:h-[14px] md:w-[14px]"
                  aria-hidden="true"
                >
                  <path d="M12 6v12" />
                  <path d="m7.5 13.5 4.5 4.5 4.5-4.5" />
                </svg>
              </button>
            </div>

            {/* Subheading under the picture: large and filling the rest of the screen on phone, a slim strip on desktop */}
            <div className="flex min-h-[66px] flex-1 flex-col items-center justify-center gap-4 px-5 py-[18px] text-center md:flex-none md:flex-row md:gap-7 md:px-[max(4vw,16px)] md:pb-3 md:pt-2.5">
              <p className="m-0 font-['Marcellus',Georgia,serif] text-[clamp(22px,6.8vw,32px)] font-normal leading-[1.15] tracking-[0.02em] md:font-['Inter',system-ui,sans-serif] md:text-[13px] md:font-medium md:uppercase md:leading-[1.35] md:tracking-[0.06em]">
                {banner.caption}
              </p>
              <Link
                to={banner.link}
                className="inline-flex flex-none items-center gap-1.5 whitespace-nowrap border-b border-[#0b0b0b] pb-1 pt-1.5 font-['Chakra_Petch',system-ui,sans-serif] text-[12.5px] font-semibold uppercase leading-none md:text-[12px] tracking-[0.08em] text-inherit no-underline dark:border-[#f4f4f6]"
              >
                {banner.linkLabel}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[13px] w-[13px]"
                  aria-hidden="true"
                >
                  <path d="M5 12h13M13 7l5 5-5 5" />
                </svg>
              </Link>
            </div>
          </section>
        );
      })}
    </div>
  );
});

HomeHeroCarousel.displayName = 'HomeHeroCarousel';

export default HomeHeroCarousel;
