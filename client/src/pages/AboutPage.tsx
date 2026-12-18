import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  cancelSmoothScroll,
  scrollToInstant,
  smoothScrollTo,
} from '../utils/smoothScroll';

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
    bg: '#0b5fae',
  },
  {
    id: 1,
    roman: '2.',
    short: 'Inspiration',
    title: 'Fusion skincare, made for Indian skin',
    video: '/images/video/Hydra24n%20Video-2.mp4',
    bg: '#c9d8b0',
  },
  {
    id: 2,
    roman: '3.',
    short: 'Climate',
    title: 'Designed for Indian climate, weather and lifestyle',
    video: '/images/video/Hydra24n%20Video-3.mp4',
    bg: '#1a1410',
  },
];

const ABOUT_PAGES: AboutSubPage[] = [
  {
    id: 'brand',
    shortTitle: 'Brand',
    title: 'About Brand',
    lead: 'Korean innovation. Japanese purity. Ayurvedic wisdom. Professional results that last.',
    img: '/images/herosection/launching-dekstop.webp',
    fit: 'cover',
    gallery: [

    ],
    rows: [
      {
        k: 'What',
        h: 'Professional salon skincare, treatments and products',
        p: 'Hydra 24n Professional Beauty offers salon-grade skincare treatments and products built around hydration and radiance. Selected products are exclusive to professional salons, complemented by home care essentials.',
      },
      {
        k: 'Why',
        h: 'Radiance, made for Indian skin',
        p: 'Indian skin faces heat, humidity and pollution every day. Hydra 24n delivers hydration-first, professionally guided skincare that is effective, accessible and designed for Indian skin.',
      },
      {
        k: 'Who',
        h: 'Made by beauty professionals, for beauty professionals',
        p: 'Created by a woman-led team with decades of experience in professional beauty. We partner with salons, therapists and skincare professionals, and serve clients of every skin type, both in the salon and at home.',
      },
      {
        k: 'Where',
        h: 'Salons and online',
        p: 'Born in Bhubaneswar, Odisha. Professional-exclusive treatments and products are available through partner salons; home care products are available at hydra24n.com and through partner salons.',
      },
      {
        k: 'When',
        h: 'Launched in November 2026',
        p: 'Hydra 24n launched in Bhubaneswar in November 2026, building on over two decades of industry experience.',
      },
      {
        k: 'How',
        h: 'Treatment, training and home care',
        p: 'We equip professionals through training workshops, seminars and in-house activities, so every treatment is delivered to a consistent standard. Formulations blend nature-derived botanicals, from Ayurvedic ashwagandha to Japanese matcha, with well-known skincare actives. Salon treatments are then extended with a recommended home care routine, such as Ultra Radiance for hydration and Matcha Face Toner for daily urban skin care.',
      },
    ],
  },
  {
    id: 'founder',
    shortTitle: 'Founder',
    title: 'About Founder',
    lead: 'Anussuya Jati founded and leads Hydra 24n Professional Beauty, a fusion skincare brand inspired by Korean, Japanese and Ayurvedic ingredients.',
    img: '/images/home/Woman.webp',
    fit: 'cover',
    rows: [
      {
        k: 'What',
        h: 'Founder, Hydra 24n',
        p: 'Anussuya Jati founded and leads Hydra 24n Professional Beauty, a fusion skincare brand inspired by Korean, Japanese and Ayurvedic ingredients.',
      },
      {
        k: 'Why',
        h: 'Why she started Hydra 24n',
        p: 'After 23 years in beauty and wellness, she set out to create skincare that blends nature-derived ingredients with modern science, so every customer feels confident in their skin.',
      },
      {
        k: 'Who',
        h: 'A woman-led startup',
        p: 'Hydra 24n is a female-founded brand, recognised by Startup India and Startup Odisha.',
      },
      {
        k: 'Where',
        h: 'Rooted in Odisha',
        p: 'Built from Bhubaneswar, Odisha, with pride in our Odia heritage.',
      },
      {
        k: 'When',
        h: 'Founded in 2026',
        p: 'Anussuya Jati founded Hydra 24n in 2026, drawing on over two decades of industry experience.',
      },
      {
        k: 'How',
        h: 'How she leads',
        p: 'She leads with care, quality and trust, uniting Korean innovation, Japanese purity and Ayurvedic wisdom in every formulation.',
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

/* ---------------------------------------------------------------------------------------------
   Header geometry. The header bar shrinks once the page is scrolled past 20px; the reels must
   fit exactly below it in either state.
--------------------------------------------------------------------------------------------- */
interface HeaderMetrics {
  topH: number; // header height at the top of the page (bar + border)
  scrolledH: number; // header height once scrolled
  firstTop: number; // where the first film starts on the page, with the header at full height
  pad: number; // extra top padding the page needs when the header overlays it
  shift: number; // how much an in-flow (sticky) header shrinks the page above the films (0 if fixed)
  border: number; // header bottom border
}

const fallbackBars = (w: number) => ({
  top: w >= 1024 ? 84 : w >= 640 ? 78 : 72,
  scrolled: w >= 1024 ? 72 : w >= 640 ? 68 : 64,
});

const initialMetrics = (): HeaderMetrics => {
  const bars = fallbackBars(typeof window !== 'undefined' ? window.innerWidth : 1024);
  const topH = bars.top + 1;
  const scrolledH = bars.scrolled + 1;
  return { topH, scrolledH, firstTop: topH, pad: 0, shift: topH - scrolledH, border: 1 };
};

const REELS_SNAP = 'y proximity'; // as in the prototype
const REELS_SCROLL_MS = 640; // deterministic smooth glide duration per film

/* Static parts of the film section styles (kept out of render). Film heights use svh, as in the
   prototype: the height stays the same while the phone's address bar shows or hides. */
const FIRST_FILM_STYLE: React.CSSProperties = {
  // --reels-comp: while a sticky header shrinks, the first film grows by the same amount, so
  // nothing below it moves and every snap point stays put. Its snap point is FIRST_FILM_SNAP.
  height: 'calc(100svh - var(--reels-first-top) + var(--reels-comp, 0px))',
};
/* The first film snaps by its bottom edge (always exactly one screen down the page), which
   doesn't move while the header resizes, so the browser never sees its snap point change.
   The marker sits right after the film, outside it: the film clips its overflow, which would
   make the marker belong to the film instead of to the page. */
const FIRST_FILM_SNAP: React.CSSProperties = { scrollSnapAlign: 'end', scrollSnapStop: 'always' };
const FILM_STYLE: React.CSSProperties = {
  height: 'calc(100svh - var(--reels-scrolled-h))',
  scrollMarginTop: '0px',
  scrollSnapAlign: 'start',
  scrollSnapStop: 'always',
};
const FOUNDER_STYLE = {
  '--founder-nav-height': 'var(--reels-scrolled-h)',
  scrollMarginTop: '0px',
  scrollSnapAlign: 'start',
  scrollSnapStop: 'always',
} as React.CSSProperties;

/* Overlays, as in the prototype: a dark gradient at the top and bottom, and a soft shade
   behind the title so it reads on any footage. Bright footage (light) gets white ones. */
const FILM_GRADIENT =
  'linear-gradient(rgba(0,0,0,0.34), rgba(0,0,0,0.08) 38%, rgba(0,0,0,0.08) 62%, rgba(0,0,0,0.38))';
const FILM_GRADIENT_LIGHT =
  'linear-gradient(rgba(255,255,255,0.3), rgba(255,255,255,0) 30%, rgba(255,255,255,0) 70%, rgba(255,255,255,0.35))';
const TITLE_SHADE = 'radial-gradient(ellipse 62% 26% at 50% 50%, rgba(0,0,0,0.42), rgba(0,0,0,0) 72%)';
/* The arrow in the round down button moves gently up and down */
const REELS_KEYFRAMES = '@keyframes reelsNudge{0%,100%{transform:translateY(-2px)}50%{transform:translateY(3px)}}';

/* Reels timing, as in the prototype */
const REEL_ZONE = 36; // px: a page counts as "on screen" when its top is this close to the header
const WHEEL_GAP_MS = 260; // wheel events closer together than this are one gesture
const WHEEL_LOCK_MS = 850; // after a move, the wheel is held this long (trackpad inertia)
const TOUCH_LOCK_MS = 700; // after a move, a new swipe waits this long
const SWIPE_PX = 40; // a swipe this long (or longer) moves one film

/* ---------------------------------------------------------------------------------------------
   One full-frame film. Memoised: changing the active film re-renders only the films whose
   props change, not the whole page.
--------------------------------------------------------------------------------------------- */
interface FilmSectionProps {
  film: FilmSlide;
  idx: number;
  isOn: boolean; // the film on screen: it plays and its title fades in
  isPaused: boolean;
  preload: 'auto' | 'metadata' | 'none';
  setSectionRef: (idx: number, el: HTMLElement | null) => void;
  setVideoRef: (idx: number, el: HTMLVideoElement | null) => void;
  onJump: (idx: number) => void;
  onNext: (idx: number) => void;
  onToggle: (idx: number) => void;
}

const FilmSection: React.FC<FilmSectionProps> = memo(
  ({ film, idx, isOn, isPaused, preload, setSectionRef, setVideoRef, onJump, onNext, onToggle }) => {
    const isFirst = idx === 0;
    const dark = !!film.light; // bright footage: dark text
    const nextLabel = idx < FILMS.length - 1 ? 'Next film' : 'Continue to About us';
    const style = React.useMemo(
      () => ({ ...(isFirst ? FIRST_FILM_STYLE : FILM_STYLE), backgroundColor: film.bg }),
      [isFirst, film.bg]
    );
    const sectionRef = useCallback((el: HTMLElement | null) => setSectionRef(idx, el), [setSectionRef, idx]);
    const videoRef = useCallback((el: HTMLVideoElement | null) => setVideoRef(idx, el), [setVideoRef, idx]);

    return (
      <section
        id={`film-${idx}`}
        data-film={idx}
        ref={sectionRef}
        style={style}
        /* the vh class is only the fallback for browsers without svh; the inline height wins elsewhere */
        className={`relative min-h-[520px] w-full overflow-hidden ${
          isFirst ? 'h-[calc(100vh-var(--reels-first-top))]' : 'h-[calc(100vh-var(--reels-scrolled-h))]'
        } ${dark ? 'text-[#0b0b0b]' : 'text-white'}`}
      >
        {/* Muted and looping; it plays only while it is the film on screen */}
        <video
          ref={videoRef}
          src={film.video}
          aria-label={film.title}
          muted
          loop
          playsInline
          disablePictureInPicture
          preload={preload}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Soft shade behind the title (.fshade) */}
        {!dark && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]" style={{ background: TITLE_SHADE }} />
        )}
        {/* Top and bottom gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: dark ? FILM_GRADIENT_LIGHT : FILM_GRADIENT }}
        />

        {/* Overlay UI (.fui) */}
        <div className="absolute inset-0 z-[2]">
          {/* Top-left: logo without the wave mark + kicker (.fk). The kicker is hidden on phones. */}
          <div className="absolute left-4 top-4 flex items-center gap-4 min-[641px]:left-8 min-[641px]:top-[22px]">
            <img
              src="/images/home/hydra-wordmark.png"
              alt="Hydra 24n Professional Beauty"
              draggable={false}
              className={`block h-[35px] w-auto flex-none select-none object-contain min-[641px]:h-[45px] ${
                dark ? 'brightness-0' : ''
              }`}
            />
            <span
              className={`${DETAIL} hidden h-[45px] flex-col justify-center border-l border-current pl-4 text-[11px] font-medium uppercase leading-[1.3] tracking-[0.06em] min-[641px]:flex`}
            >
              <span>Our journey</span>
              <span>toward radiance</span>
            </span>
          </div>

          {/* Top-right chapter list (.fl), desktop and tablet only */}
          <ul
            className={`${DETAIL} absolute right-8 top-[26px] m-0 hidden list-none p-0 text-[12px] font-medium uppercase leading-[1.45] tracking-[0.05em] min-[641px]:block`}
          >
            {FILMS.map((x, j) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => onJump(j)}
                  aria-current={j === idx ? 'true' : undefined}
                  className={`flex cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 uppercase transition-opacity ${
                    j === idx ? 'opacity-100' : 'opacity-[0.62] hover:opacity-90'
                  }`}
                >
                  <span aria-hidden="true" className={`h-[5px] w-[5px] bg-current ${j === idx ? 'opacity-100' : 'opacity-0'}`} />
                  {x.short}
                </button>
              </li>
            ))}
          </ul>

          {/* Middle-left number (.fn) */}
          <span
            className={`${HEAD} absolute left-4 top-1/2 w-10 -translate-y-1/2 text-[20px] font-normal min-[641px]:left-8 min-[641px]:w-auto`}
          >
            {film.roman}
          </span>

          {/* Center title (.ftl). It fades in and rises a little when its film comes on screen.
              Phones: starts 48px from the left (clear of the number) and ends clear of the pause button. */}
          <h2
            className={`${HEAD} absolute left-12 top-1/2 m-0 w-[calc(100vw-120px)] text-center text-[clamp(17px,5.2vw,22px)] font-normal uppercase leading-[1.2] tracking-[0.02em] [overflow-wrap:break-word] [text-wrap:balance] min-[641px]:left-1/2 min-[641px]:w-[min(86vw,900px)] min-[641px]:-translate-x-1/2 min-[641px]:text-[clamp(22px,2.4vw,34px)] min-[641px]:leading-[1.15] motion-safe:[transition:opacity_1.3s_ease_.6s,transform_1.6s_cubic-bezier(.2,.7,.2,1)_.6s] motion-reduce:-translate-y-1/2 motion-reduce:opacity-100 ${
              isOn ? '-translate-y-1/2 opacity-100' : '-translate-y-[34%] opacity-0'
            } ${dark ? '[text-shadow:0_1px_22px_rgba(255,255,255,0.7)]' : '[text-shadow:0_2px_26px_rgba(0,0,0,0.45)]'}`}
          >
            {film.title}
          </h2>

          {/* Middle-right play / pause (.fpp) */}
          <button
            type="button"
            onClick={() => onToggle(idx)}
            aria-label={isPaused ? 'Play film' : 'Pause film'}
            className={`absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border bg-transparent p-0 min-[641px]:right-7 ${
              dark ? 'border-black/45 text-[#0b0b0b]' : 'border-white/70 text-white'
            }`}
          >
            {isPaused ? (
              <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3 fill-current">
                <path d="M3 1.5l7 4.5-7 4.5z" />
              </svg>
            ) : (
              <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3 fill-current">
                <rect x="2" y="1.5" width="2.6" height="9" />
                <rect x="7.4" y="1.5" width="2.6" height="9" />
              </svg>
            )}
          </button>

          {/* Round down button (.sdown): next film; after the last film, the founder section */}
          <button
            type="button"
            onClick={() => onNext(idx)}
            aria-label={nextLabel}
            title={nextLabel}
            className={`absolute bottom-[max(24px,env(safe-area-inset-bottom))] left-1/2 z-[3] grid h-11 w-11 -translate-x-1/2 cursor-pointer touch-manipulation place-items-center rounded-full border p-0 backdrop-blur-[8px] transition-colors before:pointer-events-none before:absolute before:-inset-[5px] before:rounded-full before:border before:content-[''] ${
              dark
                ? 'border-black/50 bg-white/30 text-[#0b0b0b] before:border-black/20'
                : 'border-white/80 bg-white/[0.08] text-white before:border-white/[0.28] hover:bg-white/20'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-[15px] w-[15px] fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.4] motion-safe:animate-[reelsNudge_2.2s_ease-in-out_infinite]"
            >
              <path d="M12 5v13M6.5 12.5L12 18l5.5-5.5" />
            </svg>
          </button>
        </div>
      </section>
    );
  }
);
FilmSection.displayName = 'FilmSection';

export const AboutPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSectionId = searchParams.get('section');
  const activeSubPage = activeSectionId
    ? ABOUT_PAGES.find((p) => p.id === activeSectionId) || null
    : null;
  const isReels = !activeSubPage;

  const [activeFilm, setActiveFilm] = useState<number>(0);
  const [pausedFilms, setPausedFilms] = useState<Record<number, boolean>>({});

  const pageRootRef = useRef<HTMLDivElement | null>(null);
  const filmRefs = useRef<(HTMLElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const founderSectionRef = useRef<HTMLElement | null>(null);
  const activeFilmRef = useRef<number>(0);
  const pausedFilmsRef = useRef(pausedFilms);
  const isReelsRef = useRef(isReels);
  const metricsRef = useRef<HeaderMetrics>(initialMetrics());
  const animatingRef = useRef(false); // a goTo() animation is in progress (suppresses the idle snap backstop)
  const currentPageRef = useRef(0); // page the reader is on (-1: below the pages, in long content)
  const reelLockRef = useRef(0); // time of the last reels move (wheel, swipe, button or key)

  activeFilmRef.current = activeFilm;
  pausedFilmsRef.current = pausedFilms;
  isReelsRef.current = isReels;

  const setSectionRef = useCallback((idx: number, el: HTMLElement | null) => {
    filmRefs.current[idx] = el;
  }, []);
  const setVideoRef = useCallback((idx: number, el: HTMLVideoElement | null) => {
    videoRefs.current[idx] = el;
  }, []);

  /*
    A sticky header pushes the page down by its own height. Every frame it shrinks or grows,
    the first film takes up the difference, so the films below never move. Moving snap points
    mid-scroll is what made the browser land a few pixels off or spring back to the first film.
  */
  const syncShrinkCompensation = useCallback(() => {
    const root = pageRootRef.current;
    const bar = document.querySelector('header')?.querySelector('nav')?.firstElementChild as HTMLElement | null | undefined;
    if (!root) return;
    const { topH, scrolledH, shift, border } = metricsRef.current;
    let comp = 0;
    if (shift > 0 && bar) {
      // not rounded: films below must not move by even a sub-pixel while the header animates
      const currentH = bar.getBoundingClientRect().height + border;
      comp = Math.max(0, Math.min(topH - scrolledH, topH - currentH));
    }
    const value = `${Math.round(comp * 1000) / 1000}px`;
    if (root.style.getPropertyValue('--reels-comp') !== value) root.style.setProperty('--reels-comp', value);
  }, []);

  /*
    Measures the header and where the page starts, and publishes it as CSS variables:
    --reels-first-top   first film's top edge (header at full height)
    --reels-scrolled-h  header height once scrolled; every later film is 100svh minus this
    --reels-pad         padding the page needs if the header overlays it (0 in a normal layout)
    The page's scroll-padding-top is set to the scrolled header, so every snap point lands
    exactly under the header.
  */
  const measureHeaderMetrics = useCallback(() => {
    const w = window.innerWidth;
    const y = window.scrollY;
    const header = document.querySelector('header');
    const nav = header?.querySelector('nav');
    const primaryBar = nav?.firstElementChild as HTMLElement | null | undefined;
    const border = nav ? Math.round(parseFloat(getComputedStyle(nav).borderBottomWidth) || 0) : 1;
    const bars = fallbackBars(w);
    const shrinkDelta = bars.top - bars.scrolled;

    let topH = bars.top + border;
    let scrolledH = bars.scrolled + border;
    const barH = primaryBar ? Math.round(primaryBar.getBoundingClientRect().height) : 0;
    if (barH > 0) {
      const currentH = barH + border;
      if (y <= 20) {
        topH = currentH;
        scrolledH = Math.max(40, currentH - shrinkDelta);
      } else {
        scrolledH = currentH;
        topH = currentH + shrinkDelta;
      }
    }

    // A sticky (in-flow) header pushes the page down by its own height, so the page moves up
    // when it shrinks. A fixed header overlays the page instead.
    const headerPosition = header ? getComputedStyle(header).position : 'static';
    const inFlow = headerPosition !== 'fixed' && headerPosition !== 'absolute';
    const shift = inFlow ? topH - scrolledH : 0;
    const root = pageRootRef.current;
    const rootTopNow = root ? root.getBoundingClientRect().top + y : topH;
    const rootTop = Math.round(rootTopNow + (y > 20 ? shift : 0));
    const pad = Math.max(0, topH - rootTop);
    const firstTop = rootTop + pad;

    const prev = metricsRef.current;
    const next: HeaderMetrics = { topH, scrolledH, firstTop, pad, shift, border };
    const changed =
      prev.topH !== topH || prev.scrolledH !== scrolledH || prev.firstTop !== firstTop || prev.pad !== pad || prev.shift !== shift;
    metricsRef.current = next;

    if (root && (changed || !root.style.getPropertyValue('--reels-first-top'))) {
      root.style.setProperty('--reels-top-h', `${topH}px`);
      root.style.setProperty('--reels-scrolled-h', `${scrolledH}px`);
      root.style.setProperty('--reels-first-top', `${firstTop}px`);
      root.style.setProperty('--reels-pad', `${pad}px`);
    }
    syncShrinkCompensation();
    if (isReelsRef.current) {
      const value = `${scrolledH}px`;
      if (document.documentElement.style.scrollPaddingTop !== value) {
        document.documentElement.style.scrollPaddingTop = value;
      }
    }
    return next;
  }, [syncShrinkCompensation]);

  /*
    Reels mode on the page scroller, as in the prototype: proximity snapping (the gestures below
    move one film at a time; snapping only tidies up after ordinary scrolling). Runs before the
    first paint so nothing jumps, and is undone on leaving the page or opening a sub-page.
  */
  useLayoutEffect(() => {
    const html = document.documentElement;
    const prev = {
      snap: html.style.scrollSnapType,
      padding: html.style.scrollPaddingTop,
      anchor: html.style.overflowAnchor,
    };
    measureHeaderMetrics(); // in reels mode this also sets scroll-padding-top
    if (!isReels) return;

    html.style.scrollSnapType = REELS_SNAP;
    // The first film changes height while a sticky header shrinks; don't let scroll anchoring
    // (Chrome/Firefox) shift the page in response, so all browsers behave the same.
    html.style.overflowAnchor = 'none';

    return () => {
      cancelSmoothScroll();
      animatingRef.current = false;
      html.style.scrollSnapType = prev.snap;
      html.style.scrollPaddingTop = prev.padding;
      html.style.overflowAnchor = prev.anchor;
    };
  }, [isReels, measureHeaderMetrics]);

  // Re-measure on resize / orientation change (resize fires for both) and when the header
  // finishes its height transition. Film heights use svh, so the mobile address bar needs no JS,
  // and the browser re-snaps to the same film by itself after a resize.
  useEffect(() => {
    const primaryBar = document.querySelector('header')?.querySelector('nav')?.firstElementChild as HTMLElement | null;
    let rafId = 0;
    const sync = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measureHeaderMetrics);
    };
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.target === primaryBar && e.propertyName === 'height') sync();
    };
    window.addEventListener('resize', sync, { passive: true });
    primaryBar?.addEventListener('transitionend', onTransitionEnd);
    // Runs after layout and before paint on every frame of the header's height change.
    const ro = primaryBar && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncShrinkCompensation) : null;
    if (primaryBar) ro?.observe(primaryBar);
    let alive = true;
    document.fonts?.ready.then(() => alive && sync());
    return () => {
      alive = false;
      ro?.disconnect();
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', sync);
      primaryBar?.removeEventListener('transitionend', onTransitionEnd);
    };
  }, [measureHeaderMetrics, syncShrinkCompensation]);

  /*
    Scroll positions of every "page": the three films, then the founder section. Positions are
    those the page has with the header in its scrolled state (they don't move when it shrinks).
  */
  const getPages = useCallback(() => {
    const { scrolledH } = metricsRef.current;
    const y = window.scrollY;
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const at = (el: HTMLElement) => Math.round(el.getBoundingClientRect().top + y - scrolledH);

    const pages = FILMS.map((_, i) => {
      const el = filmRefs.current[i];
      return i === 0 || !el ? 0 : at(el);
    });
    const founder = founderSectionRef.current;
    if (founder) pages.push(at(founder));
    return pages.map((p) => Math.max(0, Math.min(maxY, p)));
  }, []);

  /*
    Animated move to one page. Snapping is paused for the length of the animation and switched
    back on once it lands on the (exact) snap point: otherwise Chrome may re-snap to the film the
    gesture started on halfway through, when a sticky header changes size under it.
    Every move also starts the reels lock (see the gestures below).
  */
  const goTo = useCallback(
    (idx: number) => {
      const pages = getPages();
      const target = Math.max(0, Math.min(pages.length - 1, idx));
      const top = pages[target];
      currentPageRef.current = target;
      reelLockRef.current = Date.now();
      if (target < FILMS.length) setActiveFilm(target); // start the next film right away

      const html = document.documentElement;
      if (Math.abs(window.scrollY - top) < 1) {
        animatingRef.current = false;
        html.style.scrollSnapType = REELS_SNAP;
        return;
      }
      animatingRef.current = true;
      html.style.scrollSnapType = 'none';
      smoothScrollTo(top, {
        duration: REELS_SCROLL_MS,
        onComplete: () => {
          animatingRef.current = false;
          html.style.scrollSnapType = REELS_SNAP;
        },
        onCancel: () => {
          animatingRef.current = false;
        },
      });
    },
    [getPages]
  );

  /*
    Reels-style scrolling, as in the prototype: one wheel / trackpad gesture or one swipe moves
    exactly one full film.
    - On a film: down goes to the next film (after the last film, to the founder section); up
      goes to the previous film.
    - On the founder section: up goes back to the last film; down is ordinary page scrolling
      (the rest of the founder section and the footer).
    - wheel / trackpad: wheel events less than 260ms apart are one gesture and move one film;
      after a move the wheel is held for 850ms, so the trackpad's inertia can't skip a film.
    - touch: while a film is on screen the finger doesn't drag the page; on release a swipe of
      40px or more moves one film (a new swipe waits 700ms after a move).
    - keyboard: arrows and Page Up / Down step one film.
  */
  useEffect(() => {
    if (!isReels) return;
    const FOUNDER = FILMS.length; // page index of the founder section

    /* The page the reader is on: a film, the founder section, or -1 (somewhere else) */
    const pageOn = () => {
      const pages = getPages();
      const y = window.scrollY;
      let on = -1;
      pages.forEach((p, i) => {
        if (Math.abs(y - p) < REEL_ZONE) on = i;
      });
      return on;
    };
    /* One step up or down. Returns false when the page should scroll normally instead. */
    const step = (dir: number) => {
      const on = pageOn();
      if (on < 0) return false;
      if (on < FOUNDER) {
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
      if (on === FOUNDER && dir < 0 && founderSectionRef.current) {
        goTo(FOUNDER - 1);
        return true;
      }
      return false;
    };

    // ---- wheel / trackpad ----
    let lastWheel = 0;
    let used = false; // this gesture has already moved a film
    let gestureStartedBelowFounder = false;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const now = Date.now();
      const pages = getPages();
      const founderTop = pages[FOUNDER] ?? 0;
      if (now - lastWheel > WHEEL_GAP_MS) {
        used = false;
        gestureStartedBelowFounder = window.scrollY > founderTop + REEL_ZONE;
      }
      lastWheel = now;
      if (gestureStartedBelowFounder) return;

      const on = pageOn();
      const inZone = (on >= 0 && on < FOUNDER) || (on === FOUNDER && e.deltaY < 0);
      const locked = animatingRef.current || now - reelLockRef.current < WHEEL_LOCK_MS;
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

    // ---- touch ----
    let touchY: number | null = null;
    let touchX = 0;
    let touchPage = -2; // film index, -1 at the top of the founder section, -2 anywhere else
    let touchActive = false; // a finger is down (keeps the idle backstop from moving the page)
    const onTouchStart = (e: TouchEvent) => {
      touchActive = true;
      if (e.touches.length !== 1) {
        touchY = null;
        return;
      }
      const on = pageOn();
      touchY = e.touches[0].clientY;
      touchX = e.touches[0].clientX;
      touchPage = on >= 0 && on < FOUNDER ? on : on === FOUNDER ? -1 : -2;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null || touchPage === -2 || !e.cancelable) return;
      const dy = touchY - e.touches[0].clientY; // > 0: finger moves up = next
      // On a film the page never follows the finger; at the top of the founder section only a
      // pull down (back to the last film) is held.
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
      if (page === -2 || Math.abs(dy) < SWIPE_PX || Math.abs(dx) > Math.abs(dy)) return;
      if (Date.now() - reelLockRef.current < TOUCH_LOCK_MS) return;
      step(dy > 0 ? 1 : -1);
    };

    // ---- keyboard ----
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      const dir = e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : 0;
      if (!dir) return;
      const on = pageOn();
      const inZone = (on >= 0 && on < FOUNDER) || (on === FOUNDER && dir < 0);
      if (!inZone) return;
      e.preventDefault();
      if (Date.now() - reelLockRef.current < WHEEL_LOCK_MS) return;
      step(dir);
    };

    // ---- remember the current page; after a resize or rotation, stay on it ----
    let scrollIdleTimer = 0;
    const onScroll = () => {
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => {
        const pages = getPages();
        const y = window.scrollY;
        if (y > pages[pages.length - 1] + 2) {
          currentPageRef.current = -1; // below the pages, in the founder section or the footer
          return;
        }
        const idx = pages.reduce((best, p, i) => (Math.abs(p - y) < Math.abs(pages[best] - y) ? i : best), 0);
        currentPageRef.current = idx;
        // Backstop: if ordinary scrolling left the page resting between two films — and no
        // finger is down and no move is running — glide smoothly onto the nearest one.
        if (!animatingRef.current && !touchActive && Math.abs(y - pages[idx]) > 2) {
          animatingRef.current = true;
          document.documentElement.style.scrollSnapType = 'none';
          smoothScrollTo(pages[idx], {
            duration: 360,
            onComplete: () => {
              animatingRef.current = false;
              document.documentElement.style.scrollSnapType = REELS_SNAP;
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
      // runs after the header has been re-measured (that rAF was queued first)
      realignRaf = requestAnimationFrame(() => {
        const idx = currentPageRef.current;
        if (idx < 0) return;
        const pages = getPages();
        const top = pages[Math.min(idx, pages.length - 1)];
        if (Math.abs(window.scrollY - top) > 1) scrollToInstant(top);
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
  }, [isReels, getPages, goTo]);

  useEffect(() => {
    if (!activeSectionId) {
      setActiveFilm(0);
    }
    cancelSmoothScroll();
    scrollToInstant(0);
  }, [activeSectionId]);

  // The film on screen is the active one; a film scrolled away stops, so it can't end and pull
  // the page back. The strip behind the header doesn't count as on screen (otherwise the last
  // film kept playing, hidden, while the founder section was showing).
  useEffect(() => {
    if (!isReels) return;
    const nodes = filmRefs.current.filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = Number(entry.target.getAttribute('data-film'));
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            setActiveFilm(idx);
          } else if (!entry.isIntersecting || entry.intersectionRatio < 0.05) {
            setActiveFilm((current) => (current === idx ? -1 : current));
          }
        });
      },
      { threshold: [0, 0.05, 0.55], rootMargin: `-${metricsRef.current.scrolledH}px 0px 0px 0px` }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [isReels]);

  // Pause the active film while the tab is hidden and resume it when visible again.
  // Reads state through refs, so the listener is added once rather than on every pause/play.
  useEffect(() => {
    if (!isReels) return;
    const onVisibilityChange = () => {
      const idx = activeFilmRef.current;
      const video = idx >= 0 ? videoRefs.current[idx] : null;
      if (!video) return;
      if (document.hidden) {
        video.pause();
      } else if (!pausedFilmsRef.current[FILMS[idx].id]) {
        video.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [isReels]);

  // As in the prototype: only the film on screen plays (muted, looping), and coming back to a
  // film carries on where it was. A film scrolled away pauses.
  useEffect(() => {
    if (!isReels) return;
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      if (idx !== activeFilm || document.hidden || pausedFilms[FILMS[idx].id]) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    });
  }, [activeFilm, isReels, pausedFilms]);

  const togglePause = useCallback((idx: number) => {
    const { id } = FILMS[idx];
    setPausedFilms((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const jumpToFilm = goTo;

  /* next film; after the last one, the founder section */
  const scrollToNextSection = useCallback((idx: number) => goTo(idx + 1), [goTo]);

  const openSubPage = (id: string) => {
    setSearchParams({ section: id });
  };

  const closeSubPage = () => {
    setSearchParams({});
  };

  const { topH: initialTopH, scrolledH: initialScrolledH, firstTop, pad } = metricsRef.current;
  const rootStyle = {
    '--reels-top-h': `${initialTopH}px`,
    '--reels-scrolled-h': `${initialScrolledH}px`,
    '--reels-first-top': `${firstTop}px`,
    '--reels-pad': `${pad}px`,
    '--reels-comp': '0px',
    paddingTop: 'var(--reels-pad)',
  } as React.CSSProperties;

  // ================= 5W2H SUB-PAGE VIEW =================
  if (activeSubPage) {
    return (
      <div
        ref={pageRootRef}
        style={rootStyle}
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
  return (
    <div
      ref={pageRootRef}
      style={rootStyle}
      className={`${DETAIL} w-full overflow-x-clip bg-[#FAF8F5] text-[#0b0b0b]`}
    >
      {/* 1. THREE FULL-FRAME VIDEO SECTIONS (.film), Instagram Reels-style snap scrolling */}
      <div className="overscroll-x-none touch-pan-y">
        <style>{REELS_KEYFRAMES}</style>
        {FILMS.map((film, idx) => (
          <React.Fragment key={film.id}>
          <FilmSection
            film={film}
            idx={idx}
            isOn={idx === activeFilm}
            isPaused={!!pausedFilms[film.id]}
            /* the film on screen loads fully; the next one (and the first) only its metadata */
            preload={idx === activeFilm ? 'auto' : idx === activeFilm + 1 || idx === 0 ? 'metadata' : 'none'}
            setSectionRef={setSectionRef}
            setVideoRef={setVideoRef}
            onJump={jumpToFilm}
            onNext={scrollToNextSection}
            onToggle={togglePause}
          />
          {idx === 0 && <span aria-hidden="true" className="-mt-px block h-px" style={FIRST_FILM_SNAP} />}
          </React.Fragment>
        ))}
      </div>

      {/* 2. FOUNDER PICTURE (LEFT) + 5W2H ABOUT LINKS & BLOG TEASER (RIGHT) (.fs) */}
      <section
        ref={founderSectionRef}
        style={FOUNDER_STYLE}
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
