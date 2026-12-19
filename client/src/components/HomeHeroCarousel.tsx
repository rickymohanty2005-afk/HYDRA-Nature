import React, { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  cancelSmoothScroll,
  prefersReducedMotion,
  scrollToInstant,
  smoothScrollTo,
} from '../utils/smoothScroll';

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
    src: `${HERO}/launching-dekstop.png`,
    mobileSrc: `${HERO}/launching-mob.png`,
    alt: 'Hydra 24n launching ceremony',
    caption: 'HYDRA 24n launching ceremony clips',
    linkLabel: 'Shop page',
    link: '/shop',
    focus: '50% 50%',
  },
  {
    id: 2,
    src: `${HERO}/Christmas-dekstop.jpeg`,
    mobileSrc: `${HERO}/Christmas-mob.jpeg`,
    alt: 'Hydra 24n Christmas offer, 25% off',
    caption: 'Christmas offer: 25% off',
    linkLabel: 'Shop the offer',
    link: '/shop',
    focus: '50% 50%',
  },
  {
    id: 3,
    src: `${HERO}/upcoming-dekstop.png`,
    mobileSrc: `${HERO}/upcoming-mob.png`,
    alt: 'Hydra 24n bestsellers and upcoming products',
    caption: 'Bestsellers and upcoming products',
    linkLabel: 'Shop bestsellers',
    link: '/shop',
    focus: '50% 50%',
  },
  {
    id: 4,
    src: `${HERO}/upcoming2-dekstop.png`,
    mobileSrc: `${HERO}/upcoming2-mob.png`,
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
const HERO_SNAP = 'y proximity';
const HERO_SCROLL_MS = 640;
const HERO_ZONE = 36;
const HERO_WHEEL_GAP_MS = 240;
const HERO_WHEEL_LOCK_MS = 740;
const HERO_TOUCH_LOCK_MS = 680;
const HERO_SWIPE_PX = 40;

/* The arrow in the round down button glides gently up and down (matches the About page reels) */
const HERO_NUDGE_KEYFRAMES =
  '@keyframes heroNudge{0%,100%{transform:translateY(-2px)}50%{transform:translateY(3px)}}';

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
  const animatingRef = useRef(false);
  const currentPageRef = useRef(0);
  const pagerLockRef = useRef(0);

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
    html.style.scrollSnapType = HERO_SNAP;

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
      cancelSmoothScroll();
      animatingRef.current = false;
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
      const target = Math.max(0, Math.min(pages.length - 1, idx));
      const top = pages[target];
      if (top === undefined) return;
      currentPageRef.current = target;
      pagerLockRef.current = Date.now();

      const html = document.documentElement;
      if (Math.abs(window.scrollY - top) < 1) {
        animatingRef.current = false;
        html.style.scrollSnapType = HERO_SNAP;
        return;
      }

      animatingRef.current = true;
      html.style.scrollSnapType = 'none';
      smoothScrollTo(top, {
        duration: HERO_SCROLL_MS,
        onComplete: () => {
          animatingRef.current = false;
          html.style.scrollSnapType = HERO_SNAP;
        },
        onCancel: () => {
          animatingRef.current = false;
        },
      });
    },
    [getPages],
  );

  /* next banner; after the last one, the footer */
  const scrollToBanner = goTo;

  /*
    One gesture = one smooth banner transition. Below the banners (the footer)
    the page scrolls normally; scrolling back up from the footer smoothly
    re-enters the banners without yanking mid-gesture.
  */
  useEffect(() => {
    const FOOTER_IDX = BANNERS.length;

    const pageOn = () => {
      const pages = getPages();
      const y = window.scrollY;
      let on = -1;
      pages.forEach((p, i) => {
        if (Math.abs(y - p) < HERO_ZONE) on = i;
      });
      return on;
    };

    const step = (dir: number) => {
      const on = pageOn();
      if (on < 0) return false;
      if (on < FOOTER_IDX) {
        if (dir > 0) {
          goTo(on + 1);
          return true;
        }
        if (on > 0) {
          goTo(on - 1);
          return true;
        }
        return false;
      }
      if (on === FOOTER_IDX && dir < 0) {
        goTo(FOOTER_IDX - 1);
        return true;
      }
      return false;
    };

    /* ---- wheel / trackpad: one smooth banner per gesture, inertia swallowed ---- */
    let lastWheel = 0;
    let used = false;
    let gestureStartedBelowFooter = false;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const now = Date.now();
      const pages = getPages();
      const footerTop = pages[pages.length - 1] ?? 0;
      if (now - lastWheel > HERO_WHEEL_GAP_MS) {
        used = false;
        gestureStartedBelowFooter = window.scrollY > footerTop + HERO_ZONE;
      }
      lastWheel = now;

      if (gestureStartedBelowFooter) return;

      const on = pageOn();
      const inZone = (on >= 0 && on < FOOTER_IDX) || (on === FOOTER_IDX && e.deltaY < 0);
      const locked = animatingRef.current || now - pagerLockRef.current < HERO_WHEEL_LOCK_MS;
      if (locked || used) {
        if (inZone || locked) e.preventDefault();
        return;
      }
      if (Math.abs(e.deltaY) < 4) return;
      if (step(e.deltaY > 0 ? 1 : -1)) {
        e.preventDefault();
        used = true;
      }
    };

    /* ---- touch: crisp one-swipe = one smooth banner (no bounce against snap) ---- */
    let touchY: number | null = null;
    let touchX = 0;
    let touchPage = -2;
    let touchActive = false;
    const onTouchStart = (e: TouchEvent) => {
      touchActive = true;
      if (e.touches.length !== 1) {
        touchY = null;
        return;
      }
      const on = pageOn();
      touchY = e.touches[0].clientY;
      touchX = e.touches[0].clientX;
      touchPage = on >= 0 && on < FOOTER_IDX ? on : on === FOOTER_IDX ? -1 : -2;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null || touchPage === -2 || !e.cancelable) return;
      const dy = touchY - e.touches[0].clientY;
      if (touchPage >= 0 || dy < 0) e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) touchActive = false;
      if (touchY === null) return;
      const t = e.changedTouches[0];
      const page = touchPage;
      const dy = t ? touchY - t.clientY : 0;
      const dx = t ? touchX - t.clientX : 0;
      touchY = null;
      if (page === -2 || Math.abs(dy) < HERO_SWIPE_PX || Math.abs(dx) > Math.abs(dy)) return;
      if (animatingRef.current || Date.now() - pagerLockRef.current < HERO_TOUCH_LOCK_MS) return;
      step(dy > 0 ? 1 : -1);
    };

    /* ---- keyboard: arrows and Page Up / Down glide smoothly one banner ---- */
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const dir =
        e.key === 'ArrowDown' || e.key === 'PageDown'
          ? 1
          : e.key === 'ArrowUp' || e.key === 'PageUp'
            ? -1
            : 0;
      if (!dir) return;
      const on = pageOn();
      const inZone = (on >= 0 && on < FOOTER_IDX) || (on === FOOTER_IDX && dir < 0);
      if (!inZone) return;
      e.preventDefault();
      if (animatingRef.current || Date.now() - pagerLockRef.current < HERO_WHEEL_LOCK_MS) return;
      step(dir);
    };

    /* ---- smooth idle backstop for manual scrollbar drags + resize realign ---- */
    let scrollIdleTimer = 0;
    const onScroll = () => {
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => {
        const pages = getPages();
        const y = window.scrollY;
        const footerTop = pages[pages.length - 1] ?? 0;
        if (y > footerTop + 2) {
          currentPageRef.current = -1;
          return;
        }
        const idx = pages.reduce(
          (best, p, i) => (Math.abs(p - y) < Math.abs(pages[best] - y) ? i : best),
          0,
        );
        currentPageRef.current = idx;
        if (!animatingRef.current && !touchActive && Math.abs(y - pages[idx]) > 2) {
          animatingRef.current = true;
          document.documentElement.style.scrollSnapType = 'none';
          smoothScrollTo(pages[idx], {
            duration: 360,
            onComplete: () => {
              animatingRef.current = false;
              document.documentElement.style.scrollSnapType = HERO_SNAP;
            },
            onCancel: () => {
              animatingRef.current = false;
            },
          });
        }
      }, 160);
    };

    let realignRaf = 0;
    const onResize = () => {
      cancelAnimationFrame(realignRaf);
      realignRaf = requestAnimationFrame(() => {
        const idx = currentPageRef.current;
        if (idx < 0) return;
        const pages = getPages();
        const top = pages[Math.min(idx, pages.length - 1)];
        if (top !== undefined && Math.abs(window.scrollY - top) > 1) {
          scrollToInstant(top);
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(scrollIdleTimer);
      cancelAnimationFrame(realignRaf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [getPages, goTo]);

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
      <style>{HERO_NUDGE_KEYFRAMES}</style>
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
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[14px] w-[14px] motion-safe:animate-[heroNudge_2.2s_ease-in-out_infinite] md:h-[15px] md:w-[15px]"
                  aria-hidden="true"
                >
                  <path d="M12 5v13M6.5 12.5L12 18l5.5-5.5" />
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