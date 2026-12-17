import React, { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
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
  - <name>-dekstop.webp  the wide photo, used on desktop (768px and wider)
  - <name>-mob.webp      the vertical crop, used on phones (below 768px)
  Give a banner its own pictures by changing its src and mobileSrc.

  Optional clips: add `video` (and `mobileVideo` for a vertical cut) to a banner. The picture
  stays as the poster and first paint; the clip is only downloaded and played while that
  banner is on screen, and paused as soon as it leaves.
*/
const HERO = '/images/herosection';

type Banner = {
  id: number;
  src: string;
  mobileSrc: string;
  video?: string;
  mobileVideo?: string;
  alt: string;
  caption: string;
  linkLabel: string;
  link: string;
  focus: string;
};

const BANNERS: Banner[] = [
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

const MOBILE_QUERY = '(max-width: 767px)';

/* React 19 knows `fetchPriority`; React 18 only passes the lowercase attribute through silently. */
const HIGH_PRIORITY = (
  Number(React.version.split('.')[0]) >= 19 ? { fetchPriority: 'high' } : { fetchpriority: 'high' }
) as React.ImgHTMLAttributes<HTMLImageElement>;

/* Fallback header heights (bar + 1px border), matching the header's Tailwind sizes. */
const fallbackBars = (w: number) => ({
  top: w >= 1024 ? 84 : w >= 640 ? 78 : 72,
  scrolled: w >= 1024 ? 72 : w >= 640 ? 68 : 64,
});
const fallbackHeader = (w: number) => {
  const bars = fallbackBars(w);
  return { topH: bars.top + 1, scrolledH: bars.scrolled + 1 };
};

/* Hoisted so sections don't get fresh style objects on every render. */
const FIRST_SECTION_STYLE: React.CSSProperties = { paddingTop: 'var(--hero-top-h)', height: '100dvh' };
const SECTION_STYLE: React.CSSProperties = { height: 'calc(100dvh - var(--hero-scrolled-h))' };

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* One shared observer plays a clip only while its banner is mostly on screen. */
let videoObserver: IntersectionObserver | null = null;
const getVideoObserver = () => {
  if (videoObserver || typeof IntersectionObserver === 'undefined') return videoObserver;
  videoObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          if (!video.src) {
            const mobile = window.matchMedia(MOBILE_QUERY).matches;
            video.src = (mobile && video.dataset.mobileSrc) || video.dataset.src || '';
          }
          video.play().catch(() => {
            /* Autoplay refused (e.g. data saver): the poster picture stays visible. */
          });
        } else {
          video.pause();
        }
      }
    },
    { threshold: 0.6 },
  );
  return videoObserver;
};

const BannerVideo: React.FC<{ src: string; mobileSrc?: string }> = memo(({ src, mobileSrc }) => {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const video = ref.current;
    const observer = getVideoObserver();
    if (!video || !observer || prefersReducedMotion()) return;
    observer.observe(video);
    return () => {
      observer.unobserve(video);
      video.pause();
    };
  }, []);
  return (
    <video
      ref={ref}
      data-src={src}
      data-mobile-src={mobileSrc}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      /* Fades in over the picture only once frames are actually playing: no black flash. */
      onPlaying={(e) => e.currentTarget.classList.remove('opacity-0')}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300"
    />
  );
});
BannerVideo.displayName = 'BannerVideo';

export const HomeHeroCarousel: React.FC = memo(() => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const headerMetricsRef = useRef(fallbackHeader(typeof window !== 'undefined' ? window.innerWidth : 1024));

  /*
    Reads the real header height. The header shrinks once the page is scrolled, so we
    measure the state it is in now and derive the other one from the known size difference.
    --hero-scrolled-h sizes every banner after the first, and the page's scroll-padding-top
    makes each snap point land exactly under the shrunk header.
  */
  const measureHeader = useCallback(() => {
    const w = window.innerWidth;
    const nav = document.querySelector('header')?.querySelector('nav');
    const primaryBar = nav?.firstElementChild as HTMLElement | null | undefined;
    const border = nav ? Math.round(parseFloat(getComputedStyle(nav).borderBottomWidth) || 0) : 1;

    const bars = fallbackBars(w);
    const shrinkDelta = bars.top - bars.scrolled; // how much the bar shrinks once the page scrolls
    let { topH, scrolledH } = fallbackHeader(w);

    const barH = primaryBar ? Math.round(primaryBar.getBoundingClientRect().height) : 0;
    if (barH > 0) {
      if (window.scrollY <= 20) {
        topH = barH + border;
        scrolledH = Math.max(40, barH - shrinkDelta) + border;
      } else {
        scrolledH = barH + border;
        topH = barH + shrinkDelta + border;
      }
    }

    const html = document.documentElement;
    const prev = headerMetricsRef.current;
    if (prev.topH === topH && prev.scrolledH === scrolledH && html.style.scrollPaddingTop === `${scrolledH}px`) {
      return; // nothing changed: skip style writes so snap points aren't recalculated
    }
    headerMetricsRef.current = { topH, scrolledH };
    rootRef.current?.style.setProperty('--hero-top-h', `${topH}px`);
    rootRef.current?.style.setProperty('--hero-scrolled-h', `${scrolledH}px`);
    html.style.scrollPaddingTop = `${scrolledH}px`;
  }, []);

  /*
    Reels-style paging on the page scroller itself (so the header keeps shrinking and the
    footer stays reachable): mandatory snapping, one banner per gesture. Whatever follows
    the banners (the footer, any other content) also becomes a snap area, so it can still
    be reached and scrolled through freely. Runs before the first paint so the banners
    never jump to the real header size, and everything is put back when the page is left.
  */
  useLayoutEffect(() => {
    const html = document.documentElement;
    const prevSnapType = html.style.scrollSnapType;
    const prevPadding = html.style.scrollPaddingTop;

    measureHeader();
    html.style.scrollSnapType = 'y mandatory';

    const tail: HTMLElement[] = [];
    for (let node: HTMLElement | null = rootRef.current; node && node !== document.body; node = node.parentElement) {
      for (let sib = node.nextElementSibling; sib; sib = sib.nextElementSibling) {
        if (sib instanceof HTMLElement && getComputedStyle(sib).scrollSnapAlign.startsWith('none')) {
          sib.style.scrollSnapAlign = 'start';
          tail.push(sib);
        }
      }
    }

    return () => {
      html.style.scrollSnapType = prevSnapType;
      html.style.scrollPaddingTop = prevPadding;
      tail.forEach((el) => el.style.removeProperty('scroll-snap-align'));
    };
  }, [measureHeader]);

  useEffect(() => {
    const primaryBar = document.querySelector('header')?.querySelector('nav')?.firstElementChild as HTMLElement | null;

    let rafId = 0;
    const sync = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measureHeader);
    };
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.target === primaryBar && e.propertyName === 'height') sync();
    };

    /* `resize` also fires after an orientation change; banner heights use dvh, so the
       mobile URL bar showing/hiding needs no JS. */
    window.addEventListener('resize', sync, { passive: true });
    primaryBar?.addEventListener('transitionend', onTransitionEnd);
    let alive = true;
    document.fonts?.ready.then(() => alive && sync());

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', sync);
      primaryBar?.removeEventListener('transitionend', onTransitionEnd);
    };
  }, [measureHeader]);

  /*
    Scroll positions of every page: each banner, then whatever follows them (the footer),
    whose position is clamped to the end of the page.
  */
  const getPages = useCallback(() => {
    const { scrolledH } = headerMetricsRef.current;
    const y = window.scrollY;
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    const pages = sectionRefs.current.map((el, i) =>
      i === 0 || !el ? 0 : Math.round(el.getBoundingClientRect().top + y - scrolledH),
    );
    const last = sectionRefs.current[BANNERS.length - 1];
    if (last) pages.push(Math.min(maxY, Math.round(last.getBoundingClientRect().bottom + y - scrolledH)));
    return pages.map((p) => Math.max(0, Math.min(maxY, p)));
  }, []);

  const goTo = useCallback(
    (idx: number) => {
      const pages = getPages();
      const top = pages[Math.max(0, Math.min(pages.length - 1, idx))];
      if (top === undefined) return;
      window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    },
    [getPages],
  );

  /* next banner; after the last one, the footer */
  const scrollToBanner = goTo;

  /*
    One gesture = one banner. CSS snapping alone lets a short swipe spring back and lets a
    mouse-wheel step or trackpad swipe settle on the same banner, so the direction of each
    gesture picks the page. Below the banners (long content after them) the page scrolls normally.
  */
  useEffect(() => {
    const nearest = (pages: number[], y: number) =>
      pages.reduce((best, p, i) => (Math.abs(p - y) < Math.abs(pages[best] - y) ? i : best), 0);
    /* Inside the banner pages (not deeper in content that follows them)? */
    const inPager = (pages: number[], y: number) => y <= pages[pages.length - 1] + 2;

    /* ---- touch: the finger scrolls natively; on release we finish the move ---- */
    let touchStartY = 0;
    let touchStartT = 0;
    let touchStartIdx = -1;
    let touchStartX = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        touchStartIdx = -1;
        return;
      }
      const pages = getPages();
      const y = window.scrollY;
      touchStartIdx = inPager(pages, y) ? nearest(pages, y) : -1;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      touchStartT = e.timeStamp;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartIdx < 0 || e.touches.length > 0) return;
      const t = e.changedTouches[0];
      const dy = touchStartY - t.clientY; // > 0: swipe up (next)
      const dx = touchStartX - t.clientX;
      const startIdx = touchStartIdx;
      touchStartIdx = -1;
      if (Math.abs(dx) > Math.abs(dy)) return; // horizontal gesture: not ours
      const velocity = Math.abs(dy) / Math.max(1, e.timeStamp - touchStartT); // px/ms
      const pages = getPages();
      const deliberate = Math.abs(dy) >= 40 || (Math.abs(dy) >= 12 && velocity > 0.35);
      const target = deliberate ? startIdx + Math.sign(dy) : startIdx;
      const top = pages[Math.max(0, Math.min(pages.length - 1, target))];
      if (Math.abs(window.scrollY - top) > 1) {
        window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    };

    /* ---- wheel / trackpad: one page per gesture, inertia tail swallowed ---- */
    let acc = 0;
    let locked = false;
    let lastWheelT = 0;
    let unlockTimer = 0;
    const scheduleUnlock = () => {
      window.clearTimeout(unlockTimer);
      // unlock once the wheel has been quiet for a moment (trackpad inertia has stopped)
      unlockTimer = window.setTimeout(() => {
        locked = false;
        acc = 0;
      }, 180);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // pinch zoom / sideways
      const pages = getPages();
      const y = window.scrollY;
      if (!inPager(pages, y)) return;
      const idx = nearest(pages, y);
      const dir = Math.sign(e.deltaY);
      // scrolling down from the last page into long content after the banners: let it through
      if (dir > 0 && idx === pages.length - 1 && pages[idx] < document.documentElement.scrollHeight - window.innerHeight - 2) {
        return;
      }
      e.preventDefault();
      if (locked) {
        scheduleUnlock();
        return;
      }
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1;
      if (e.timeStamp - lastWheelT > 200 || Math.sign(acc) !== dir) acc = 0;
      lastWheelT = e.timeStamp;
      acc += e.deltaY * unit;
      if (Math.abs(acc) < 24) return;
      locked = true;
      acc = 0;
      const top = pages[Math.max(0, Math.min(pages.length - 1, idx + dir))];
      window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      scheduleUnlock();
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.clearTimeout(unlockTimer);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('wheel', onWheel);
    };
  }, [getPages]);

  const { topH: initialTopH, scrolledH: initialScrolledH } = headerMetricsRef.current;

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
            style={isFirst ? FIRST_SECTION_STYLE : SECTION_STYLE}
            /* h-screen is only the fallback for browsers without dvh (the inline height wins elsewhere) */
            className="relative flex h-screen w-full snap-start snap-always flex-col overflow-hidden border-b border-[#e6e6e6] bg-white dark:border-[#26262e] dark:bg-[#0a0a0c]"
          >
            {/*
              Picture: on phones it takes all the height the subheading leaves, up to a 3:4 crop;
              on desktop it fills all the space above the subheading strip.
            */}
            <div className="relative min-h-0 w-full overflow-hidden bg-[#f3f3f1] dark:bg-[#171717] max-md:max-h-[133.333vw] max-md:flex-[999_1_0%] md:flex-1">
              <Link
                to={banner.link}
                className="block h-full w-full focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#0b0b0b]"
                aria-label={`${banner.linkLabel}: ${banner.caption}`}
              >
                <picture className="block h-full w-full">
                  <source media={MOBILE_QUERY} srcSet={banner.mobileSrc} />
                  <img
                    src={banner.src}
                    alt={banner.alt}
                    style={{ objectPosition: banner.focus }}
                    className="absolute inset-0 h-full w-full select-none object-cover"
                    loading={isFirst ? 'eager' : 'lazy'}
                    {...(isFirst ? HIGH_PRIORITY : undefined)}
                    decoding={isFirst ? 'sync' : 'async'}
                    draggable={false}
                  />
                </picture>
                {banner.video && <BannerVideo src={banner.video} mobileSrc={banner.mobileVideo} />}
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
            <div className="flex min-h-[66px] flex-col items-center justify-center gap-4 px-5 py-[18px] text-center max-md:flex-[1_0_auto] md:flex-none md:flex-row md:gap-7 md:px-[max(4vw,16px)] md:pb-3 md:pt-2.5">
              <p className="m-0 font-['Marcellus',Georgia,serif] text-[clamp(22px,6.8vw,32px)] font-normal leading-[1.15] tracking-[0.02em] md:font-['Inter',system-ui,sans-serif] md:text-[13px] md:font-medium md:uppercase md:leading-[1.35] md:tracking-[0.06em]">
                {banner.caption}
              </p>
              <Link
                to={banner.link}
                className="inline-flex flex-none items-center gap-1.5 whitespace-nowrap border-b border-[#0b0b0b] pb-1 pt-1.5 font-['Chakra_Petch',system-ui,sans-serif] text-[12.5px] font-semibold uppercase leading-none tracking-[0.08em] text-inherit no-underline dark:border-[#f4f4f6] md:text-[12px]"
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