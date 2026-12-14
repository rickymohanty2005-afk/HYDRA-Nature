import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const NIGHT_INGREDIENTS = ['Retinol', 'Peptides', 'Ceramide', 'Ylang Ylang Oil'];

export const NIGHT_RITUAL = [
  { step: '01', text: 'Cleanse and pat dry.' },
  { step: '02', text: 'Apply a pea-sized amount.' },
  { step: '03', text: 'Start 2–3 nights a week.' },
];

/* focus: which part of the banner must always stay visible on desktop
   when the screen shape differs from the picture shape.
   Examples: 'center', 'left center', 'right center', 'center top', '30% 50%'. */
const SLIDES = [
  { id: 1, src: '/images/home/banner1.webp', alt: 'Hydra Skincare Formulation Banner 1', link: '/shop', focus: 'center' },
  { id: 2, src: '/images/home/banner2.jpeg', alt: 'Hydra Skincare Formulation Banner 2', link: '/shop', focus: 'center' },
  { id: 3, src: '/images/home/banner3.jpeg', alt: 'Hydra Skincare Formulation Banner 3', link: '/shop', focus: 'center' },
  { id: 4, src: '/images/home/banner4.webp', alt: 'Hydra Skincare Formulation Banner 4', link: '/shop', focus: 'center' },
  // { id: 5, src: '/images/home/banner5.jpeg', alt: 'Hydra Skincare Formulation Banner 5', link: '/shop', focus: 'center' },
];

const TOTAL = SLIDES.length;
const AUTOPLAY_MS = 6000;
const SWIPE_PX = 45;

/* ------------------------------------------------------------------
   LAYOUT
   - Desktop (≥ 768px): one full-screen frame. The banner runs edge
     to edge, left to right, from under the header to the bottom of
     the window, with no gaps or bars (object-cover). If the screen
     is a different shape from the picture, a thin strip is trimmed
     from the edges; set each slide's `focus` to keep the important
     part (product, headline) in view. Slides cross-fade with a slow
     zoom-out. The arrows float in a small frosted card,
     bottom left.
   - Phones: the banner is shown whole in a 16:9 frame so text inside
     it stays readable, with a blurred copy filling any gap. The
     controls sit underneath on white.

   --hero-top is your fixed header's height. Set it to match exactly.
------------------------------------------------------------------- */

export const HomeHeroCarousel: React.FC = () => {
  const [active, setActive] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchX = useRef<number | null>(null);

  const paused = hoverPaused || reducedMotion;

  const next = useCallback(() => setActive((i) => (i + 1) % TOTAL), []);
  const prev = useCallback(() => setActive((i) => (i - 1 + TOTAL) % TOTAL), []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Autoplay. Restarts the timer whenever the slide changes, so a manual
  // click always gets a full viewing time.
  useEffect(() => {
    if (paused || TOTAL < 2) return;
    const timer = window.setTimeout(next, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [active, paused, next]);

  // Preload the next banner so the change is instant.
  useEffect(() => {
    const img = new Image();
    img.src = SLIDES[(active + 1) % TOTAL].src;
  }, [active]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') prev();
    if (e.key === 'ArrowRight') next();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(delta) > SWIPE_PX) (delta < 0 ? next : prev)();
  };

  const arrowBtn =
    'grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[#0b0b0b]/15 bg-white text-[#0b0b0b] ' +
    'shadow-[0_2px_10px_-4px_rgba(0,0,0,0.25)] transition-all duration-200 hover:border-[#0b0b0b] hover:bg-[#0b0b0b] hover:text-white ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b0b0b] active:scale-95 md:h-11 md:w-11';

  return (
    <section
      className="hh-carousel relative w-full bg-white pt-[var(--hero-top)] text-[#0b0b0b] [--hero-top:72px] sm:[--hero-top:78px] lg:[--hero-top:84px]"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHoverPaused(false);
      }}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-roledescription="carousel"
      aria-label="Hydra Skincare featured banners"
    >
      {/* ── Stage ── */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#f4f1ee] md:aspect-auto md:h-[calc(100svh-var(--hero-top))] md:min-h-[480px]">
        {SLIDES.map((slide, index) => {
          const isActive = active === index;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-[900ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
                isActive ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
              }`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${TOTAL}`}
              aria-hidden={!isActive}
            >
              {/* Blurred fill: covers any empty space around the banner */}
              <img
                src={slide.src}
                alt=""
                aria-hidden="true"
                className={`hh-fill absolute inset-0 h-full w-full scale-110 object-cover blur-2xl saturate-[1.15] md:hidden ${
                  isActive && !reducedMotion ? 'hh-drift' : ''
                }`}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
              />
              <div aria-hidden="true" className="absolute inset-0 bg-white/25 md:hidden" />

              {/* The banner itself: always shown whole */}
              <Link
                to={slide.link}
                tabIndex={isActive ? 0 : -1}
                className="relative flex h-full w-full items-center justify-center focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#0b0b0b]"
                aria-label={`Shop now: banner ${index + 1}`}
              >
                <img
                  src={slide.src}
                  alt={slide.alt}
                  style={{ objectPosition: slide.focus }}
                  className={`h-full w-full select-none object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,0.12)] md:object-cover md:drop-shadow-none ${
                    isActive && !reducedMotion ? 'hh-zoom' : ''
                  }`}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  {...({ fetchpriority: index === 0 ? 'high' : 'auto' } as React.ImgHTMLAttributes<HTMLImageElement>)}
                  decoding="async"
                  draggable={false}
                />
              </Link>
            </div>
          );
        })}

        {/* ── Desktop arrows: small frosted card, bottom left ── */}
        <div className="absolute bottom-6 left-6 z-20 hidden md:block">
          <Controls
            onPrev={prev}
            onNext={next}
            arrowBtn={arrowBtn}
            className="rounded-full border border-white/50 bg-white/55 p-1.5 shadow-[0_10px_40px_-16px_rgba(0,0,0,0.35)] backdrop-blur-lg"
          />
        </div>
      </div>

      {/* ── Mobile controls: below the banner ── */}
      <div className="md:hidden">
        <Controls onPrev={prev} onNext={next} arrowBtn={arrowBtn} className="justify-start px-5 py-3" />
      </div>

      <p className="sr-only" aria-live="polite">
        Banner {active + 1} of {TOTAL}
      </p>

      <style>{`
        @keyframes hh-drift { from { transform: scale(1.18); } to { transform: scale(1.1); } }
        @media (min-width: 768px) {
          .hh-carousel .hh-zoom { animation: hh-zoom ${AUTOPLAY_MS + 1500}ms ease-out forwards; }
        }
        @keyframes hh-zoom { from { transform: scale(1.06); } to { transform: scale(1); } }
        .hh-carousel .hh-drift { animation: hh-drift ${AUTOPLAY_MS + 1500}ms ease-out forwards; }
      `}</style>
    </section>
  );
};

/* ------------------------------------------------------------------ */

interface ControlsProps {
  onPrev: () => void;
  onNext: () => void;
  arrowBtn: string;
  className?: string;
}

const Controls: React.FC<ControlsProps> = ({ onPrev, onNext, arrowBtn, className = '' }) => (
  <div className={`flex items-center gap-2 ${className}`}>
    <button type="button" onClick={onPrev} aria-label="Previous banner" className={arrowBtn}>
      <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
    </button>
    <button type="button" onClick={onNext} aria-label="Next banner" className={arrowBtn}>
      <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
    </button>
  </div>
);

export default HomeHeroCarousel;