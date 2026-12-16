import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PREDEFINED_BLOGS } from '../data/blogsData';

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
    roman: 'I.',
    short: 'Radiance',
    title: 'Where Hydration Meets Radiance',
    video: '/images/video/Hydra24n%20video-1.mp4',
    bg: '#0a5fb0',
  },
  {
    id: 1,
    roman: 'II.',
    short: 'Formula',
    title: 'Korean formula, made for Indian skin',
    video: '/images/video/Hydra24n%20Video-2.mp4',
    bg: '#8a1f3d',
  },
  {
    id: 2,
    roman: 'III.',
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
    img: '/images/home/banner1.webp',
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
    lead: 'Anusuya Jati founded Zulynz Beauty Global Pvt Ltd and its first brand, Hydra 24n.',
    img: '/images/home/Woman.webp',
    fit: 'cover',
    rows: [
      {
        k: 'What',
        h: 'Founder, Zulynz Beauty Global',
        p: 'Anusuya Jati leads Zulynz Beauty Global Pvt Ltd, the company behind Hydra 24n Professional Beauty.',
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
    img: '/images/home/banner3.jpeg',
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
    id: 'organization',
    shortTitle: 'Organization',
    title: 'About Organization',
    lead: 'Zulynz Beauty Global Pvt Ltd is the beauty company behind Hydra 24n Professional Beauty.',
    img: '/images/home/banner2.jpeg',
    fit: 'cover',
    badges: ['Startup India', 'Startup Odisha', 'Female founder', 'ISO Certified', 'FDA Approved'],
    facts: [
      { label: 'Company', value: 'Zulynz Beauty Global Pvt Ltd' },
      { label: 'Brand', value: 'Hydra 24n Professional Beauty' },
      { label: 'CIN', value: 'U96020OD2024PTC045226' },
      { label: 'GSTIN', value: '21AACCZ3623K1ZF' },
      { label: 'Email', value: 'care@hydra24n.com' },
      { label: 'Phone', value: '+91 81179 69889' },
      {
        label: 'Corporate office',
        value: 'Shop no 3, Sector - 30E, Near Gazania Banquet, Rohtak, HR - 124001 (India)',
      },
      {
        label: 'Branch office',
        value: 'Plot no. 4270, Ghatikia, Kalinga nagar, Khorda, Odisha - 751029',
      },
    ],
    rows: [
      {
        k: 'What',
        h: 'Our organization',
        p: 'Zulynz Beauty Global Pvt Ltd creates and markets professional skincare. Hydra 24n is its first brand.',
      },
      {
        k: 'Why',
        h: 'Why we are here',
        p: 'We don’t just manufacture products, we create confidence and serve solutions through innovation, care, quality, and excellence in every drop.',
      },
      {
        k: 'Who',
        h: 'Who we serve',
        p: 'Customers who shop online, and salon professionals who use and recommend our products.',
      },
      {
        k: 'Where',
        h: 'Where we work',
        p: 'Corporate office in Rohtak, Haryana. Branch office in Bhubaneswar, Odisha.',
      },
      {
        k: 'When',
        h: 'When we began',
        p: 'Incorporated in 2024. Hydra 24n launched in November 2026.',
      },
      {
        k: 'How',
        h: 'How we work',
        p: 'Online orders with cash on delivery or Razorpay, partner salons, and a transparent return policy.',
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
      { name: 'Anusuya Jati', role: 'Founder & CEO', img: '/images/home/Woman.webp' },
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
  const filmRefs = useRef<(HTMLElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const ringRefs = useRef<(SVGCircleElement | null)[]>([]);
  const founderSectionRef = useRef<HTMLElement | null>(null);
  const lastPlayedRef = useRef<number>(-1);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSectionId]);

  useEffect(() => {
    if (activeSubPage) return;
    const nodes = filmRefs.current.filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = Number(entry.target.getAttribute('data-film'));
          if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
            setActiveFilm(idx);
          } else {
            // Scrolled away: stop it, so it can't end and pull the page back
            setActiveFilm((current) => (current === idx ? -1 : current));
          }
        });
      },
      { threshold: [0.55] }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [activeSubPage]);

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
      if (pausedFilms[FILMS[idx].id] || video.ended) video.pause();
      else video.play().catch(() => {});
    });
  }, [activeFilm, activeSubPage, pausedFilms]);

  const togglePause = (idx: number) => {
    const { id } = FILMS[idx];
    const video = videoRefs.current[idx];
    if (video?.ended) {
      setPausedFilms((prev) => ({ ...prev, [id]: false }));
      video.play().catch(() => {});
      return;
    }
    setPausedFilms((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const jumpToFilm = (idx: number) => {
    const el = filmRefs.current[idx];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToNextSection = (idx: number) => {
    if (idx < FILMS.length - 1) {
      jumpToFilm(idx + 1);
    } else {
      founderSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleFilmEnded = (idx: number) => {
    setEndedFilms((prev) => ({ ...prev, [FILMS[idx].id]: true }));
    if (idx === activeFilm && idx < FILMS.length - 1) jumpToFilm(idx + 1);
  };

  const updateRing = (idx: number, video: HTMLVideoElement) => {
    const ring = ringRefs.current[idx];
    if (ring && video.duration) {
      ring.style.strokeDashoffset = String(100 - (video.currentTime / video.duration) * 100);
    }
  };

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
  return (
    <div
      className={`${DETAIL} w-full bg-[#FAF8F5] text-[#0b0b0b]`}
    >
      {/* 1. THREE FULL-FRAME VIDEO SECTIONS (.film), smooth scrolling in order */}
      <div className="scroll-smooth">
        {FILMS.map((film, idx) => {
          const isPaused = !!pausedFilms[film.id] || !!endedFilms[film.id];
          const nextLabel =
            idx < FILMS.length - 1 ? `Next: ${FILMS[idx + 1].short}` : 'About Us';

          return (
            <section
              key={film.id}
              id={`film-${idx}`}
              data-film={idx}
              ref={(el) => {
                filmRefs.current[idx] = el;
              }}
              style={{ backgroundColor: film.bg }}
              className={`relative w-full overflow-hidden ${
                idx === 0
                  ? 'h-[calc(100dvh-72px)] scroll-mt-[72px] sm:h-[calc(100dvh-78px)] sm:scroll-mt-[78px] lg:h-[calc(100dvh-84px)] lg:scroll-mt-[84px]'
                  : 'h-[calc(100dvh-64px)] scroll-mt-[64px] sm:h-[calc(100dvh-68px)] sm:scroll-mt-[68px] lg:h-[calc(100dvh-72px)] lg:scroll-mt-[72px]'
              } ${film.light ? 'text-[#0b0b0b]' : 'text-white'}`}
            >
              <video
                ref={(el) => {
                  videoRefs.current[idx] = el;
                }}
                src={film.video}
                aria-label={film.title}
                muted
                playsInline
                preload={idx === 0 || idx === activeFilm || idx === activeFilm + 1 ? 'metadata' : 'none'}
                onPlay={() => setEndedFilms((prev) => ({ ...prev, [film.id]: false }))}
                onTimeUpdate={(e) => updateRing(idx, e.currentTarget)}
                onEnded={() => handleFilmEnded(idx)}
                className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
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
                {/* Top-left brand mark + kicker (.fk) */}
                <div className="absolute left-4 top-6 flex items-start gap-4 sm:left-8">
                  <strong className="text-[18px] font-light uppercase leading-none tracking-[0.02em] sm:text-[26px]">
                    Hydra 24n
                  </strong>
                  <span className="hidden pt-0.5 text-[11px] font-medium uppercase leading-[1.25] tracking-[0.06em] sm:inline">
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
                  className={`${HEAD} absolute left-4 top-1/2 -translate-y-1/2 text-[20px] sm:left-8`}
                >
                  {film.roman}
                </span>

                {/* Center Title (.ftl) */}
                <h2
                  className={`${HEAD} absolute left-1/2 top-1/2 m-0 w-[min(82vw,900px)] -translate-x-1/2 -translate-y-1/2 text-center text-[clamp(22px,2.4vw,34px)] font-normal uppercase leading-[1.15] tracking-[0.02em] ${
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
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-current bg-transparent transition-colors hover:bg-current/15 sm:right-7"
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

                {/* Bottom-center dual rings (.frings) + attached smooth scroll-down arrow */}
                <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2.5">
                  <svg
                    className="h-[30px] w-[56px]"
                    viewBox="0 0 62 34"
                    aria-hidden="true"
                  >
                    <circle
                      cx="17"
                      cy="17"
                      r="15.5"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                    <circle
                      cx="45"
                      cy="17"
                      r="15.5"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                    <circle
                      ref={(el) => {
                        ringRefs.current[idx] = el;
                      }}
                      cx="45"
                      cy="17"
                      r="15.5"
                      pathLength={100}
                      transform="rotate(-90 45 17)"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeDasharray="100"
                      strokeDashoffset="100"
                      className="transition-[stroke-dashoffset] duration-300 ease-linear"
                    />
                  </svg>

                  <button
                    type="button"
                    onClick={() => scrollToNextSection(idx)}
                    aria-label={`Scroll down to ${nextLabel}`}
                    title={`Scroll down to ${nextLabel}`}
                    className="group flex flex-col items-center gap-1 focus:outline-none"
                  >
                    <span className="text-[10px] font-medium uppercase tracking-[0.14em] opacity-80 transition-opacity group-hover:opacity-100">
                      {nextLabel}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-current/70 bg-transparent transition-all duration-300 group-hover:translate-y-0.5 group-hover:border-current group-hover:bg-current/15">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4 animate-bounce"
                        aria-hidden="true"
                      >
                        <path d="M12 5v14" />
                        <path d="m19 12-7 7-7-7" />
                      </svg>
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
        className={`${WRAP} grid scroll-mt-[64px] grid-cols-1 items-stretch gap-[clamp(32px,7vw,140px)] pb-18 pt-20 sm:scroll-mt-[68px] md:grid-cols-2 md:pt-24 lg:scroll-mt-[72px]`}
      >
        <div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[4px] bg-[#f3f3f1]">
            <img
              src="/images/home/Woman.webp"
              alt="Anusuya Jati, Founder"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
            <b className={`${HEAD} text-[18px] font-normal uppercase`}>Anusuya Jati</b>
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
                className="group grid w-full flex-1 grid-cols-[72px_minmax(0,1fr)_auto] content-center items-baseline gap-3 border-b border-[#e6e6e6] py-[18px] text-left sm:grid-cols-[96px_minmax(0,1fr)_auto]"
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
