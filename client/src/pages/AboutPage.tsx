import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';

interface FilmSlide {
  id: number;
  roman: string;
  short: string;
  title: string;
  video: string;
  bg: string;
  light?: boolean; // bright footage: use dark overlay text
}

interface W5Row {
  k: string;
  h: string;
  p: string;
}

interface AboutSubPage {
  id: string;
  shortTitle: string;
  title: string;
  lead: string;
  img: string;
  fit: 'cover' | 'contain';
  rows: W5Row[];
  gallery?: string[];
  badges?: string[];
  facts?: { label: string; value: string }[];
  team?: { name: string; role: string; img?: string }[];
}

const FILMS: FilmSlide[] = [
  {
    id: 0,
    roman: '1.',
    short: 'Radiance',
    title: 'Where Hydration Meets Radiance',
    video: '/images/video/Hydra24n%20video-1.mp4',
    bg: '#0a5fb0',
  },
  {
    id: 1,
    roman: '2.',
    short: 'Formula',
    title: 'Inspiration fusion skin care made for indian skin',
    video: '/images/video/Hydra24n%20Video-2.mp4',
    bg: '#8a1f3d',
  },
  {
    id: 2,
    roman: '3.',
    short: 'Climate',
    title: 'Designed for Indian climate, weather and lifestyle',
    video: '/images/video/Hydra24n%20Video-3.mp4',
    bg: '#ffffff',
    light: true,
  },
];

const ABOUT_PAGES: AboutSubPage[] = [
  {
    id: 'brand',
    shortTitle: 'Brand',
    title: 'About Brand',
    lead: 'Hydra 24n Professional Beauty is fusion skincare made for Indian climate, weather and lifestyle.',
    img: '/images/herosection/launching-dekstop.webp',
    fit: 'cover',
    gallery: [
      
    ],
    rows: [
      {
        k: 'What',
        h: 'A professional skincare brand',
        p: 'Hydra 24n Professional Beauty is the first brand of Zulynz Beauty Global Pvt Ltd: daily home-care products and salon facials built around hydration and radiance.',
      },
      {
        k: 'Why',
        h: 'Radiance, made for Indian skin',
        p: 'Indian skin lives with heat, humidity and pollution. Hydra 24n brings a Korean formula approach to Indian skin, at a price that stays fair.',
      },
      {
        k: 'Who',
        h: 'Made by beauty professionals',
        p: 'Created by a team of experienced professional-beauty people with 23+ years in beauty and wellness, for every skin type, at home and in the salon.',
      },
      {
        k: 'Where',
        h: 'Online and in salons',
        p: 'Born in Bhubaneswar, Odisha. Sold on hydra24n.com and through partner salons across India.',
      },
      {
        k: 'When',
        h: 'Launched in 2026',
        p: 'Hydra 24n launched in Bhubaneswar in November 2026.',
      },
      {
        k: 'How',
        h: 'Two ranges, one ritual',
        p: 'Ultra Radiance for daily home care. Brightening for salon facials, including a six-step facial kit.',
      },
      {
        k: 'How much',
        h: 'Professional care, fair price',
        p: 'Thoughtfully formulated skincare accessible for daily routines and professional salon treatments alike.',
      },
    ],
  },
  {
    id: 'founder',
    shortTitle: 'Founder',
    title: 'About Founder',
    lead: 'Anussuya Jati founded Zulynz Beauty Global Pvt Ltd and its first brand, Hydra 24n.',
    img: '/images/home/Woman.webp',
    fit: 'cover',
    rows: [
      {
        k: 'What',
        h: 'Founder, Zulynz Beauty Global',
        p: 'Anussuya Jati leads Zulynz Beauty Global Pvt Ltd, the company behind Hydra 24n Professional Beauty.',
      },
      {
        k: 'Why',
        h: 'Confidence in every drop',
        p: 'We don’t just manufacture products, we create confidence and serve solutions through innovation, care, quality, and excellence in every drop.',
      },
      {
        k: 'Who',
        h: 'A woman-led startup',
        p: 'Hydra 24n is a female-founded brand, recognised by Startup India and Startup Odisha.',
      },
      {
        k: 'Where',
        h: 'Rooted in Odisha',
        p: 'Building the brand from Bhubaneswar, Odisha, serving customers and salons nationwide.',
      },
      {
        k: 'When',
        h: 'Since 2024',
        p: 'Zulynz Beauty Global was incorporated in 2024. Hydra 24n launched in 2026.',
      },
      {
        k: 'How',
        h: 'Science-led, salon-tested',
        p: 'Combining 23+ years of beauty and wellness experience with ISO-certified, FDA-approved modern formulations.',
      },
    ],
  },
  {
    id: 'motto',
    shortTitle: 'Motto',
    title: 'About Motto',
    lead: 'Where Hydration Meets Radiance.',
    img: '/images/herosection/upcoming-dekstop.webp',
    fit: 'cover',
    rows: [
      {
        k: 'What',
        h: 'Our motto',
        p: 'Where Hydration Meets Radiance. Every Hydra 24n product starts with hydration and works toward a radiant look.',
      },
      {
        k: 'Why',
        h: 'Why hydration first',
        p: 'Skin that stays comfortably hydrated looks smoother and brighter. That is the base of every formula we make.',
      },
      {
        k: 'Who',
        h: 'Who it is for',
        p: 'Indian skin of every type, in every season.',
      },
      {
        k: 'Where',
        h: 'Where it comes from',
        p: 'Fusion skincare specially designed for Indian climate, weather and lifestyle.',
      },
      {
        k: 'When',
        h: 'When it works',
        p: 'Morning and night: cleanse, tone, treat, moisturise and protect.',
      },
      {
        k: 'How',
        h: 'How we keep it',
        p: 'Korean formula thinking with ingredients such as rice water, matcha, niacinamide and hyaluronic acid.',
      },
    ],
  },
  {
    id: 'team',
    shortTitle: 'Team',
    title: 'About Team',
    lead: 'A team of experienced professional-beauty people.',
    img: '/images/home/blog-lunch.jpeg',
    fit: 'cover',
    team: [
      { name: 'Anussuya Jati', role: 'Founder & CEO', img: '/images/home/Woman.webp' },
      { name: 'Anuraj ', role: 'CMO', img: '/images/home/cmo.webp' },
      { name: 'Plaban ', role: 'IT & Development', img: '/images/home/Development-head.webp' },
      { name: 'Kartik', role: 'Digital Marketing', img: '/images/home/Digital%20Marketing.jpeg' },
      { name: 'prangya', role: 'HR', img: '/images/home/HR.jpeg' },
    ],
    rows: [
      {
        k: 'What',
        h: 'Who we are',
        p: 'Hydra 24n is built by a team of experienced professional-beauty people.',
      },
      {
        k: 'Why',
        h: 'Why we do it',
        p: 'To give Indian skin professional-level care at a fair price.',
      },
      {
        k: 'Where',
        h: 'Where we are',
        p: 'Bhubaneswar, Odisha, and Rohtak, Haryana.',
      },
      {
        k: 'How',
        h: 'How we work with salons',
        p: 'Salons use the Brightening facial range in treatments and offer the Ultra Radiance range for clients to take home.',
      },
    ],
  },
];

export const AboutPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSectionId = searchParams.get('section');
  const activeSubPage = activeSectionId
    ? ABOUT_PAGES.find((p) => p.id === activeSectionId) || null
    : null;

  const [activeFilm, setActiveFilm] = useState<number>(0);
  const [pausedFilms, setPausedFilms] = useState<Record<number, boolean>>({});
  const [endedFilms, setEndedFilms] = useState<Record<number, boolean>>({});

  const pageRootRef = useRef<HTMLDivElement | null>(null);
  const filmRefs = useRef<(HTMLElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const founderSectionRef = useRef<HTMLElement | null>(null);
  const activeFilmRef = useRef<number>(0);
  const lastPlayedRef = useRef<number>(-1);
  const scrollLockUntilRef = useRef<number>(0);
  const lastWheelTimeRef = useRef<number>(0);
  const lastPeakDeltaRef = useRef<number>(0);
  const headerMetricsRef = useRef<{ topH: number; scrolledH: number }>({
    topH: typeof window !== 'undefined' ? (window.innerWidth >= 1024 ? 85 : window.innerWidth >= 640 ? 79 : 73) : 85,
    scrolledH: typeof window !== 'undefined' ? (window.innerWidth >= 1024 ? 73 : window.innerWidth >= 640 ? 69 : 65) : 73,
  });

  useEffect(() => {
    activeFilmRef.current = activeFilm;
  }, [activeFilm]);

  const measureHeaderMetrics = useCallback(() => {
    const w = window.innerWidth;
    const header = document.querySelector('header');
    const nav = header?.querySelector('nav');
    const primaryBar = nav?.firstElementChild as HTMLElement | null;
    const borderBottom = nav ? Math.round(parseFloat(getComputedStyle(nav).borderBottomWidth) || 0) : 1;
    const fallbackTop = (w >= 1024 ? 84 : w >= 640 ? 78 : 72) + borderBottom;
    const fallbackScrolled = (w >= 1024 ? 72 : w >= 640 ? 68 : 64) + borderBottom;
    const shrinkDelta = fallbackTop - fallbackScrolled;

    const measuredBarH = primaryBar ? Math.round(primaryBar.getBoundingClientRect().height) : 0;
    const currentH = measuredBarH > 0 ? measuredBarH + borderBottom : 0;

    let topH = fallbackTop;
    let scrolledH = fallbackScrolled;
    if (currentH > 0) {
      if (window.scrollY <= 20) {
        topH = currentH;
        scrolledH = Math.max(40, currentH - shrinkDelta);
      } else {
        scrolledH = currentH;
        topH = currentH + shrinkDelta;
      }
    }

    headerMetricsRef.current = { topH, scrolledH };

    const rootEl = pageRootRef.current;
    if (rootEl) {
      rootEl.style.setProperty('--reels-top-h', `${topH}px`);
      rootEl.style.setProperty('--reels-scrolled-h', `${scrolledH}px`);
      rootEl.style.setProperty('--reels-delta-h', `${Math.max(0, topH - scrolledH)}px`);
    }
    if (!activeSubPage) {
      document.documentElement.style.scrollPaddingTop = `${scrolledH}px`;
    }
    return { topH, scrolledH };
  }, [activeSubPage]);

  const getSnapTargetTop = useCallback((el: HTMLElement | null, idx?: number) => {
    if (idx === 0) return 0;
    if (!el) return 0;
    const { topH, scrolledH } = headerMetricsRef.current;
    const delta = window.scrollY <= 20 ? Math.max(0, topH - scrolledH) : 0;
    const finalDocTop = el.getBoundingClientRect().top + window.scrollY - delta;
    return Math.max(0, Math.round(finalDocTop - scrolledH));
  }, []);

  const scrollElementToViewportFit = useCallback(
    (el: HTMLElement | null, idx?: number, behavior: ScrollBehavior = 'smooth') => {
      if (!el && idx !== 0) return;
      const targetTop = getSnapTargetTop(el, idx);
      window.scrollTo({ top: targetTop, behavior });
    },
    [getSnapTargetTop]
  );

  // Dynamically measure primary nav bar height (ignoring open mobile/search drawers)
  // and update CSS variables & snap alignment on resize / orientation change
  useEffect(() => {
    if (activeSubPage) return;

    const header = document.querySelector('header');
    const primaryBar = header?.querySelector('nav')?.firstElementChild as HTMLElement | null;

    let rafId = 0;
    const syncMetrics = (realign = false) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        measureHeaderMetrics();
        if (realign) {
          const idx = activeFilmRef.current;
          if (idx >= 0 && idx < FILMS.length) {
            const el = filmRefs.current[idx];
            if (el) {
              const targetTop = getSnapTargetTop(el, idx);
              if (Math.abs(window.scrollY - targetTop) > 2) {
                window.scrollTo({ top: targetTop, behavior: 'auto' });
              }
            }
          }
        }
      });
    };

    syncMetrics(false);

    const onResize = () => syncMetrics(true);
    const onOrientationChange = () => {
      window.setTimeout(() => syncMetrics(true), 120);
    };
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.propertyName === 'height') {
        syncMetrics(false);
      }
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange);
    window.visualViewport?.addEventListener('resize', onResize);
    primaryBar?.addEventListener('transitionend', onTransitionEnd);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.visualViewport?.removeEventListener('resize', onResize);
      primaryBar?.removeEventListener('transitionend', onTransitionEnd);
    };
  }, [activeSubPage, measureHeaderMetrics, getSnapTargetTop]);

  // Apply Instagram Reels-style mandatory vertical snap scrolling on the viewport root while in the reels zone
  useEffect(() => {
    if (activeSubPage) return;
    const html = document.documentElement;
    const prevSnapType = html.style.scrollSnapType;
    const prevScrollPaddingTop = html.style.scrollPaddingTop;
    const prevOverflowX = html.style.overflowX;
    const prevOverscrollX = html.style.overscrollBehaviorX;

    const { scrolledH } = measureHeaderMetrics();
    html.style.scrollPaddingTop = `${scrolledH}px`;
    html.style.overflowX = 'clip';
    html.style.overscrollBehaviorX = 'none';

    const syncSnapMode = () => {
      const founderEl = founderSectionRef.current;
      if (!founderEl) {
        html.style.scrollSnapType = 'y mandatory';
        return;
      }
      const { scrolledH: sH } = headerMetricsRef.current;
      const founderTop = founderEl.getBoundingClientRect().top + window.scrollY - sH;
      // Keep mandatory snapping across all reels and the top edge of the founder section;
      // release snapping once scrolling deeper into the founder/footer area.
      html.style.scrollSnapType = window.scrollY <= founderTop + 24 ? 'y mandatory' : 'none';
    };

    syncSnapMode();
    window.addEventListener('scroll', syncSnapMode, { passive: true });
    window.addEventListener('resize', syncSnapMode, { passive: true });

    return () => {
      window.removeEventListener('scroll', syncSnapMode);
      window.removeEventListener('resize', syncSnapMode);
      html.style.scrollSnapType = prevSnapType;
      html.style.scrollPaddingTop = prevScrollPaddingTop;
      html.style.overflowX = prevOverflowX;
      html.style.overscrollBehaviorX = prevOverscrollX;
    };
  }, [activeSubPage, measureHeaderMetrics]);

  // Desktop mouse wheel / trackpad & keyboard one-step reel navigation (with trackpad inertia deduplication)
  useEffect(() => {
    if (activeSubPage) return;

    const getNearestReelIndex = () => {
      const { topH, scrolledH } = headerMetricsRef.current;
      const headerH = window.scrollY <= 20 ? topH : scrolledH;
      let bestIdx = 0;
      let bestDist = Infinity;
      filmRefs.current.forEach((el, i) => {
        if (!el) return;
        const dist = Math.abs(el.getBoundingClientRect().top - headerH);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      });
      return bestIdx;
    };

    const stepReel = (direction: 1 | -1) => {
      const { scrolledH } = headerMetricsRef.current;
      const founderEl = founderSectionRef.current;
      const founderTop = founderEl ? founderEl.getBoundingClientRect().top - scrolledH : Infinity;

      // Scrolling up from the top of the founder section returns cleanly to the last reel
      if (founderTop <= 24 && direction < 0) {
        const lastIdx = FILMS.length - 1;
        setActiveFilm(lastIdx);
        scrollElementToViewportFit(filmRefs.current[lastIdx], lastIdx, 'smooth');
        return;
      }

      const currentIdx = getNearestReelIndex();
      if (direction > 0) {
        if (currentIdx < FILMS.length - 1) {
          const nextIdx = currentIdx + 1;
          setActiveFilm(nextIdx);
          scrollElementToViewportFit(filmRefs.current[nextIdx], nextIdx, 'smooth');
        } else if (founderEl) {
          scrollElementToViewportFit(founderEl, undefined, 'smooth');
        }
      } else if (currentIdx > 0) {
        const prevIdx = currentIdx - 1;
        setActiveFilm(prevIdx);
        scrollElementToViewportFit(filmRefs.current[prevIdx], prevIdx, 'smooth');
      }
    };

    const onWheel = (e: WheelEvent) => {
      // Ignore horizontal trackpad swipes or tiny jitter
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || Math.abs(e.deltaY) < 12) return;

      const { scrolledH } = headerMetricsRef.current;
      const founderEl = founderSectionRef.current;
      const founderTop = founderEl ? founderEl.getBoundingClientRect().top - scrolledH : Infinity;

      // If user is already deep inside the founder/footer section, let normal scroll work
      if (founderTop < -24) return;
      // If user is at the top of the founder section scrolling down, let normal scroll continue
      if (founderTop <= 24 && e.deltaY > 0) return;

      e.preventDefault();
      const now = Date.now();
      const absDelta = Math.abs(e.deltaY);
      const timeSinceLast = now - lastWheelTimeRef.current;
      lastWheelTimeRef.current = now;

      // Ignore decaying trackpad inertia tail from the same gesture
      if (now < scrollLockUntilRef.current) {
        if (absDelta > lastPeakDeltaRef.current) {
          lastPeakDeltaRef.current = absDelta;
        }
        return;
      }
      if (timeSinceLast < 140 && absDelta <= lastPeakDeltaRef.current) {
        return;
      }

      lastPeakDeltaRef.current = absDelta;
      scrollLockUntilRef.current = now + 680;
      stepReel(e.deltaY > 0 ? 1 : -1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'PageDown' && e.key !== 'ArrowUp' && e.key !== 'PageUp') {
        return;
      }

      const { scrolledH } = headerMetricsRef.current;
      const founderEl = founderSectionRef.current;
      const founderTop = founderEl ? founderEl.getBoundingClientRect().top - scrolledH : Infinity;
      const isDown = e.key === 'ArrowDown' || e.key === 'PageDown';

      if (founderTop < -24) return;
      if (founderTop <= 24 && isDown) return;

      e.preventDefault();
      const now = Date.now();
      if (now < scrollLockUntilRef.current) return;
      scrollLockUntilRef.current = now + 480;
      stepReel(isDown ? 1 : -1);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeSubPage, scrollElementToViewportFit]);

  useEffect(() => {
    if (!activeSectionId) {
      setActiveFilm(0);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeSectionId]);

  useEffect(() => {
    if (activeSubPage) return;
    const nodes = filmRefs.current.filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = Number(entry.target.getAttribute('data-film'));
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            setActiveFilm(idx);
          } else if (!entry.isIntersecting) {
            // Scrolled completely away: stop it so it can't end and pull the page back
            setActiveFilm((current) => (current === idx ? -1 : current));
          }
        });
      },
      { threshold: [0, 0.55] }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [activeSubPage]);

  // Pause active video when browser tab is hidden and resume when visible again
  useEffect(() => {
    if (activeSubPage) return;
    const onVisibilityChange = () => {
      const idx = activeFilmRef.current;
      const video = idx >= 0 ? videoRefs.current[idx] : null;
      if (!video) return;
      if (document.hidden) {
        video.pause();
      } else if (!pausedFilms[FILMS[idx].id] && !video.ended) {
        video.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [activeSubPage, pausedFilms]);

  // Only the film on screen plays; arriving on a film starts it from the beginning
  useEffect(() => {
    if (activeSubPage) {
      lastPlayedRef.current = -1;
      return;
    }
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      if (idx !== activeFilm) {
        video.pause();
        return;
      }
      if (lastPlayedRef.current !== idx) {
        lastPlayedRef.current = idx;
        video.currentTime = 0;
      }
      if (document.hidden || pausedFilms[FILMS[idx].id] || video.ended) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    });
  }, [activeFilm, activeSubPage, pausedFilms]);

  const togglePause = useCallback((idx: number) => {
    const { id } = FILMS[idx];
    const video = videoRefs.current[idx];
    if (video?.ended) {
      video.currentTime = 0;
      setEndedFilms((prev) => (prev[id] ? { ...prev, [id]: false } : prev));
      setPausedFilms((prev) => (prev[id] ? { ...prev, [id]: false } : prev));
      video.play().catch(() => {});
      return;
    }
    setPausedFilms((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const jumpToFilm = useCallback(
    (idx: number) => {
      const el = filmRefs.current[idx];
      if (!el) return;
      setActiveFilm(idx);
      scrollElementToViewportFit(el, idx, 'smooth');
    },
    [scrollElementToViewportFit]
  );

  const scrollToNextSection = useCallback(
    (idx: number) => {
      if (idx < FILMS.length - 1) {
        jumpToFilm(idx + 1);
      } else {
        scrollElementToViewportFit(founderSectionRef.current, undefined, 'smooth');
      }
    },
    [jumpToFilm, scrollElementToViewportFit]
  );

  const handleFilmEnded = useCallback(
    (idx: number) => {
      const filmId = FILMS[idx].id;
      setEndedFilms((prev) => (prev[filmId] ? prev : { ...prev, [filmId]: true }));
      if (idx === activeFilmRef.current && idx < FILMS.length - 1) {
        jumpToFilm(idx + 1);
      }
    },
    [jumpToFilm]
  );

  const openSubPage = (id: string) => {
    setSearchParams({ section: id });
  };

  const closeSubPage = () => {
    setSearchParams({});
  };

  // ================= 5W2H SUB-PAGE VIEW =================
  if (activeSubPage) {
    return (
      <div
        className={`${DETAIL} w-full bg-[#FAF8F5] text-[#0b0b0b]`}
      >
        {/* Header + Picture (.sh) */}
        <section
          className={`${WRAP} grid grid-cols-1 items-end gap-[6vw] pb-14 pt-16 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]`}
        >
          <div>
            <p className="m-0 text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]">
              <button
                type="button"
                onClick={closeSubPage}
                className="uppercase tracking-[0.09em] hover:text-[#0b0b0b] hover:underline"
              >
                About Us
              </button>{' '}
              / {activeSubPage.shortTitle}
            </p>
            <h1
              className={`${HEAD} mb-5 mt-2.5 text-[clamp(40px,5vw,72px)] font-normal uppercase leading-none tracking-[0.01em] [text-wrap:balance]`}
            >
              {activeSubPage.title}
            </h1>
            <p className="m-0 max-w-[32em] text-[clamp(18px,1.6vw,22px)] leading-[1.5]">
              {activeSubPage.lead}
            </p>
          </div>
      
        </section>

        {/* 5W2H Rows (.w5) */}
        <section className={WRAP}>
          <div className="border-t border-[#0b0b0b]">
            {activeSubPage.rows.map((r) => (
              <div
                key={r.k}
                className="grid grid-cols-1 gap-2 border-b border-[#e6e6e6] py-8 md:grid-cols-[minmax(150px,1fr)_minmax(0,2.4fr)] md:gap-[4vw]"
              >
                <div className={`${HEAD} text-[clamp(28px,3vw,44px)] font-normal uppercase leading-none`}>
                  {r.k}
                </div>
                <div>
                  <h3 className={`${TECH} mb-2 mt-1 text-[20px] font-semibold leading-[1.3]`}>
                    {r.h}
                  </h3>
                  <p className="m-0 max-w-[62ch] text-[17px] leading-[1.6]">{r.p}</p>
                </div>
              </div>
            ))}

            {/* Team Grid if present */}
            {activeSubPage.team && activeSubPage.team.length > 0 && (
              <div className="grid grid-cols-1 gap-4 border-b border-[#e6e6e6] py-8 md:grid-cols-[minmax(150px,1fr)_minmax(0,2.4fr)] md:gap-[4vw]">
                <div className={`${HEAD} text-[clamp(28px,3vw,44px)] font-normal uppercase leading-none`}>
                  Team
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {activeSubPage.team.map((m) => (
                    <figure key={m.name} className="m-0">
                      <div className="relative aspect-[3/4] overflow-hidden rounded-[4px] bg-[#f3f3f1]">
                        {m.img ? (
                          <img
                            src={m.img}
                            alt={m.name}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className={`${HEAD} absolute inset-0 flex items-center justify-center text-[56px] text-[#0b0b0b]/25`}>
                            {m.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <figcaption className="mt-2.5">
                        <b className={`${TECH} block text-[16px] font-medium`}>{m.name}</b>
                        <span className="text-[14px] text-[#6b6b6b]">
                          {m.role}
                        </span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}

            {/* Facts & Badges if present */}
            {((activeSubPage.facts && activeSubPage.facts.length > 0) ||
              (activeSubPage.badges && activeSubPage.badges.length > 0)) && (
              <div className="grid grid-cols-1 gap-4 border-b border-[#e6e6e6] py-8 md:grid-cols-[minmax(150px,1fr)_minmax(0,2.4fr)] md:gap-[4vw]">
                <div className={`${HEAD} text-[clamp(28px,3vw,44px)] font-normal uppercase leading-none`}>
                  Facts
                </div>
                <div>
                  {activeSubPage.facts && activeSubPage.facts.length > 0 && (
                    <table className="w-full border-collapse text-[15px]">
                      <tbody>
                        {activeSubPage.facts.map((f, idx) => (
                          <tr key={f.label}>
                            <th
                              className={`w-[34%] py-2.5 pr-4 text-left align-top text-[12px] font-medium uppercase tracking-[0.08em] text-[#6b6b6b] ${
                                idx === 0 ? 'border-t border-[#e6e6e6]' : ''
                              }`}
                            >
                              {f.label}
                            </th>
                            <td
                              className={`border-b border-[#e6e6e6] py-2.5 break-words ${
                                idx === 0 ? 'border-t' : ''
                              }`}
                            >
                              {f.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {activeSubPage.badges && activeSubPage.badges.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      {activeSubPage.badges.map((b) => (
                        <span
                          key={b}
                          className={`${TECH} rounded-[6px] border border-[#0b0b0b] px-3 py-2 text-[12px] font-semibold uppercase tracking-[0.06em]`}
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Picture strip (.gstrip) */}
          {activeSubPage.gallery && activeSubPage.gallery.length > 0 && (
            <div className="grid grid-cols-1 gap-[clamp(12px,2vw,28px)] pb-2 pt-14 sm:grid-cols-3">
              {activeSubPage.gallery.map((src, idx) => (
                <div
                  key={idx}
                  className="relative aspect-square overflow-hidden rounded-[4px] bg-[#f3f3f1]"
                >
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Next links (.snext) */}
          <nav
            aria-label="More about us"
            className="flex flex-wrap items-center gap-x-7 gap-y-3 pb-20 pt-12"
          >
            <button
              type="button"
              onClick={closeSubPage}
              className={`${HEAD} border-b border-[#e6e6e6] text-[22px] font-normal uppercase transition-colors hover:border-[#0b0b0b]`}
            >
              ← Back to About Us
            </button>
            {ABOUT_PAGES.filter((p) => p.id !== activeSubPage.id).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => openSubPage(p.id)}
                className={`${HEAD} border-b border-[#e6e6e6] text-[22px] font-normal uppercase transition-colors hover:border-[#0b0b0b]`}
              >
                {p.title}
              </button>
            ))}
            <Link
              to="/career"
              className={`${HEAD} border-b border-[#e6e6e6] text-[22px] font-normal uppercase transition-colors hover:border-[#0b0b0b]`}
            >
              Careers
            </Link>
          </nav>
        </section>
      </div>
    );
  }

  // ================= MAIN ABOUT US VIEW (3 FULL-FRAME VIDEO SECTIONS + FOUNDER/5W2H) =================
  const initialTopH = headerMetricsRef.current.topH;
  const initialScrolledH = headerMetricsRef.current.scrolledH;

  return (
    <div
      ref={pageRootRef}
      style={
        {
          '--reels-top-h': `${initialTopH}px`,
          '--reels-scrolled-h': `${initialScrolledH}px`,
          '--reels-delta-h': `${Math.max(0, initialTopH - initialScrolledH)}px`,
        } as React.CSSProperties
      }
      className={`${DETAIL} w-full overflow-x-clip bg-[#FAF8F5] text-[#0b0b0b]`}
    >
      {/* 1. THREE FULL-FRAME VIDEO SECTIONS (.film), Instagram Reels-style snap scrolling */}
      <div className="overscroll-x-none touch-pan-y">
        {FILMS.map((film, idx) => {
          const isFirst = idx === 0;
          const isPaused = !!pausedFilms[film.id] || !!endedFilms[film.id];
          const nextLabel =
            idx < FILMS.length - 1 ? `Next: ${FILMS[idx + 1].short}` : 'About Us';
          const videoPreload =
            idx === activeFilm ? 'auto' : idx === activeFilm + 1 || isFirst ? 'metadata' : 'none';

          return (
            <section
              key={film.id}
              id={`film-${idx}`}
              data-film={idx}
              ref={(el) => {
                filmRefs.current[idx] = el;
              }}
              style={{
                backgroundColor: film.bg,
                height: isFirst
                  ? 'calc(100dvh - var(--reels-top-h))'
                  : 'calc(100dvh - var(--reels-scrolled-h))',
                minHeight: isFirst
                  ? 'calc(100dvh - var(--reels-top-h))'
                  : 'calc(100dvh - var(--reels-scrolled-h))',
                scrollMarginTop: isFirst ? 'var(--reels-delta-h)' : '0px',
                scrollSnapAlign: 'start',
                scrollSnapStop: 'always',
              }}
              className={`relative w-full overflow-hidden ${film.light ? 'text-[#0b0b0b]' : 'text-white'}`}
            >
              <video
                ref={(el) => {
                  videoRefs.current[idx] = el;
                }}
                src={film.video}
                aria-label={film.title}
                autoPlay={isFirst}
                muted
                playsInline
                disablePictureInPicture
                preload={videoPreload}
                onPlay={() =>
                  setEndedFilms((prev) => (prev[film.id] ? { ...prev, [film.id]: false } : prev))
                }
                onEnded={() => handleFilmEnded(idx)}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />

              {/* Scrim overlay (not needed on bright footage) */}
              {!film.light && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(rgba(0,0,0,0.36), rgba(0,0,0,0.10) 38%, rgba(0,0,0,0.10) 62%, rgba(0,0,0,0.42))',
                  }}
                />
              )}

              {/* Overlay UI (.fui) */}
              <div className="absolute inset-0 z-10">
                {/* Top-left brand logo + kicker (.fk) */}
                <div className="absolute left-4 top-5 flex items-center gap-3.5 sm:left-8 sm:top-6 sm:gap-4">
                  <img
                    src="/images/home/hydra-wordmark.png"
                    alt="Hydra 24n Professional Beauty"
                    draggable={false}
                    className={`h-8 w-auto select-none object-contain sm:h-11 ${
                      film.light ? 'brightness-0' : 'drop-shadow-[0_1px_10px_rgba(0,0,0,0.28)]'
                    }`}
                  />
                  <span className="hidden text-[11px] font-medium uppercase leading-[1.25] tracking-[0.06em] sm:inline">
                    Our journey
                    <br />
                    toward radiance
                  </span>
                </div>

                {/* Top-right chapter list (.fl) */}
                <ul className="absolute right-4 top-5 m-0 list-none p-0 text-[11px] font-medium uppercase leading-[1.6] tracking-[0.06em] sm:right-8 sm:top-6 sm:text-[12px]">
                  {FILMS.map((x, j) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        onClick={() => jumpToFilm(j)}
                        className={`flex items-center gap-2 uppercase transition-opacity sm:gap-2.5 ${
                          j === idx ? 'opacity-100' : 'opacity-55 hover:opacity-90'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-[5px] w-[5px] bg-current ${
                            j === idx ? 'opacity-100' : 'opacity-0'
                          }`}
                        />
                        {x.short}
                      </button>
                    </li>
                  ))}
                </ul>

                {/* Middle-left Roman numeral (.fn) */}
                <span
                  className={`${HEAD} absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] sm:left-8 sm:text-[20px]`}
                >
                  {film.roman}
                </span>

                {/* Center Title (.ftl) */}
                <h2
                  className={`${HEAD} absolute left-1/2 top-1/2 m-0 w-[min(64vw,260px)] -translate-x-1/2 -translate-y-1/2 text-center text-[14px] font-normal uppercase leading-[1.3] tracking-[0.03em] [text-wrap:balance] sm:w-[min(82vw,900px)] sm:text-[clamp(22px,2.4vw,34px)] sm:leading-[1.15] sm:tracking-[0.02em] ${
                    film.light ? '' : '[text-shadow:0_1px_18px_rgba(0,0,0,0.28)]'
                  }`}
                >
                  {film.title}
                </h2>

                {/* Middle-right Play / Pause (.fpp) */}
                <button
                  type="button"
                  onClick={() => togglePause(idx)}
                  aria-label={isPaused ? 'Play film' : 'Pause film'}
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-current bg-transparent transition-colors hover:bg-current/15 sm:right-7 sm:h-11 sm:w-11"
                >
                  {isPaused ? (
                    <svg viewBox="0 0 12 12" className="h-3 w-3 fill-current">
                      <path d="M3 1.5l7 4.5-7 4.5z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 12 12" className="h-3 w-3 fill-current">
                      <rect x="2" y="1.5" width="2.6" height="9" />
                      <rect x="7.4" y="1.5" width="2.6" height="9" />
                    </svg>
                  )}
                </button>

                {/* attached smooth scroll-down arrow */}
                <div className="absolute bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
                  <button
                    type="button"
                    onClick={() => scrollToNextSection(idx)}
                    aria-label={`Scroll down to ${nextLabel}`}
                    title={`Scroll down to ${nextLabel}`}
                    className="group flex touch-manipulation cursor-pointer flex-col items-center gap-2 focus:outline-none"
                  >
               
                    <span
                      className={`inline-flex items-center justify-center rounded-full border p-[5px] transition-all duration-300 ${
                        film.light
                          ? 'border-[#0b0b0b]/20 group-hover:border-[#0b0b0b]/45'
                          : 'border-white/30 group-hover:border-white/55'
                      }`}
                    >
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] backdrop-blur-sm transition-all duration-300 group-hover:scale-[1.03] ${
                          film.light
                            ? 'border-[#0b0b0b]/85 bg-[#0b0b0b]/10 text-[#0b0b0b] group-hover:bg-[#0b0b0b]/15'
                            : 'border-white/90 bg-white/15 text-white group-hover:bg-white/25'
                        }`}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-[18px] w-[18px] transition-transform duration-300 group-hover:translate-y-0.5"
                          aria-hidden="true"
                        >
                          <path d="M12 6v12" />
                          <path d="m7.5 13.5 4.5 4.5 4.5-4.5" />
                        </svg>
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* 2. FOUNDER PICTURE (LEFT) + 5W2H ABOUT LINKS & BLOG TEASER (RIGHT) (.fs) */}
      <section
        ref={founderSectionRef}
        style={
          {
            '--founder-nav-height': 'var(--reels-scrolled-h)',
            scrollMarginTop: '0px',
            scrollSnapAlign: 'start',
            scrollSnapStop: 'always',
          } as React.CSSProperties
        }
        className={`${WRAP} grid grid-cols-1 items-stretch gap-[clamp(32px,7vw,140px)] pb-16 pt-20 md:h-[calc(100dvh-var(--founder-nav-height))] md:grid-cols-2 md:py-[clamp(16px,2.5vh,32px)]`}
      >
        <div className="md:flex md:h-full md:min-h-0 md:flex-col">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[4px] bg-[#f3f3f1] md:min-h-0 md:flex-1 md:aspect-auto">
            <img
              src="/images/home/Woman.webp"
              alt="Anussuya Jati, Founder"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
            <b className={`${HEAD} text-[18px] font-normal uppercase`}>Anussuya Jati</b>
            <span className="text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]">
              Founder of hydra24n
            </span>
          </div>
        </div>

        <div className="flex flex-col md:pb-[calc(18px*1.5+0.75rem)]">
          {/* 5W2H About Links (.alist) — rows stretch to match the founder image height */}
          <nav
            aria-label="About pages"
            className="flex flex-1 flex-col border-t border-[#0b0b0b]"
          >
            {ABOUT_PAGES.map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => openSubPage(pg.id)}
                className="group grid w-full flex-1 grid-cols-[72px_minmax(0,1fr)_auto] content-center items-baseline gap-3 border-b border-[#e6e6e6] py-[18px] text-left sm:grid-cols-[96px_minmax(0,1fr)_auto] md:py-[clamp(8px,1.25vh,18px)]"
              >
                <small className="text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]">
                  About
                </small>
                <strong
                  className={`${HEAD} text-[clamp(28px,3vw,46px)] font-normal uppercase leading-none transition-transform duration-300 group-hover:translate-x-2.5`}
                >
                  {pg.shortTitle}
                </strong>
                <i className={`${TECH} text-[22px] font-normal not-italic`}>→</i>
              </button>
            ))}
          </nav>
        </div>
      </section>

    </div>
  );
};

export default AboutPage;
