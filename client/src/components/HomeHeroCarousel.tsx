import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

export const NIGHT_INGREDIENTS = ['Retinol', 'Peptides', 'Ceramide', 'Ylang Ylang Oil'];

export const NIGHT_RITUAL = [
  { step: '01', text: 'Cleanse and pat dry.' },
  { step: '02', text: 'Apply a pea-sized amount.' },
  { step: '03', text: 'Start 2–3 nights a week.' },
];

const SLIDES = [
  { id: 1, src: '/images/home/banner1.webp', alt: 'Hydra Skincare Formulation Banner 1', link: '/shop', focus: 'center' },
  { id: 2, src: '/images/home/banner2.jpeg', alt: 'Hydra Skincare Formulation Banner 2', link: '/shop', focus: 'center' },
  { id: 3, src: '/images/home/banner3.jpeg', alt: 'Hydra Skincare Formulation Banner 3', link: '/shop', focus: 'center' },
  { id: 4, src: '/images/home/banner4.webp', alt: 'Hydra Skincare Formulation Banner 4', link: '/shop', focus: 'center' },
];

export const HomeHeroCarousel: React.FC = () => {
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  const scrollToBanner = (idx: number) => {
    const target = sectionRefs.current[idx];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="w-full scroll-smooth bg-white text-[#0b0b0b] dark:bg-[#0a0a0c] dark:text-[#f4f4f6]"
      aria-label="Hydra Skincare featured banners"
    >
      {SLIDES.map((slide, index) => {
        const isFirst = index === 0;
        const hasNext = index < SLIDES.length - 1;

        return (
          <section
            key={slide.id}
            id={`home-banner-${slide.id}`}
            ref={(el) => {
              sectionRefs.current[index] = el;
            }}
            className={`relative w-full overflow-hidden bg-white dark:bg-[#0a0a0c] ${
              isFirst
                ? 'pt-[72px] sm:pt-[78px] lg:pt-[84px] md:h-[100dvh]'
                : 'scroll-mt-[64px] sm:scroll-mt-[68px] lg:scroll-mt-[72px] md:h-[calc(100dvh-68px)] lg:h-[calc(100dvh-72px)]'
            }`}
          >
            <div className="relative aspect-video w-full overflow-hidden md:aspect-auto md:h-full">
              <Link
                to={slide.link}
                className="block h-full w-full focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#0b0b0b]"
                aria-label={`Shop now: banner ${index + 1}`}
              >
                <img
                  src={slide.src}
                  alt={slide.alt}
                  style={{ objectPosition: slide.focus }}
                  className="h-full w-full select-none object-cover"
                  loading={isFirst ? 'eager' : 'lazy'}
                  {...({ fetchpriority: isFirst ? 'high' : 'auto' } as React.ImgHTMLAttributes<HTMLImageElement>)}
                  decoding="async"
                  draggable={false}
                />
              </Link>

              {hasNext && (
                <button
                  type="button"
                  onClick={() => scrollToBanner(index + 1)}
                  aria-label={`Scroll to banner ${index + 2}`}
                  title={`Next banner (${index + 2}/${SLIDES.length})`}
                  className="absolute bottom-4 left-1/2 z-20 hidden h-10 w-10 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-white/60 bg-black/35 text-white backdrop-blur-md transition-all duration-200 hover:translate-y-0.5 hover:bg-black/60 md:flex"
                >
                  <ChevronDown className="h-5 w-5 animate-bounce" strokeWidth={1.8} />
                </button>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default HomeHeroCarousel;
