import React, { useEffect, useRef } from 'react';

/**
 * HydraHaloLoader — "Aqua halo" loading animation (Option 03).
 *
 * A glowing aqua crescent spins around a ring, tapering at both ends and
 * changing length as it turns; a thin inner arc turns the other way, a short
 * outer arc drifts, and small sparks of light are shed from the brightest part
 * of the crescent. Drawn in code on a <canvas> (no images, video or GIF).
 *
 *  - `fullscreen`: centered overlay on the deep water-blue background, with the
 *    tagline underneath (use while the whole site is loading).
 *  - default (in-page): transparent background, for a section or route that is
 *    loading. Colours follow the site theme: glowing light when <html> has the
 *    `dark` class, deeper blues on the light theme. Force one with `theme`.
 *  - `size`: width and height of the halo area in CSS pixels.
 *  - Respects prefers-reduced-motion (a still halo, no motion).
 */
interface HydraHaloLoaderProps {
  fullscreen?: boolean;
  label?: string;
  /** line shown under the halo on the fullscreen loader; pass '' to hide it */
  tagline?: string;
  /** halo area in CSS pixels (default 240 full screen, 120 in-page) */
  size?: number;
  /** 'auto' follows the site theme (in-page) and is always dark full screen */
  theme?: 'auto' | 'dark' | 'light';
}

type Palette = {
  core: string;
  aqua: string;
  aquaL: string;
  sky: string;
  sky2: string;
  elec: string;
  comp: GlobalCompositeOperation;
  k: number;
};

/* Colours: Aqua Splash turquoise, sky blue and electric blue.
   Dark: the light adds up into a glow. Light: deeper tones painted normally. */
const DARK: Palette = { core: '#ffffff', aqua: '#5CCDD3', aquaL: '#9FE6EA', sky: '#7DD3FC', sky2: '#38BDF8', elec: '#1E9BFF', comp: 'lighter', k: 1 };
const LIGHT: Palette = { core: '#03458f', aqua: '#1fa9b0', aquaL: '#2fb9bf', sky: '#1a98d8', sky2: '#0d84cc', elec: '#1463ff', comp: 'source-over', k: 0.8 };

const TAU = Math.PI * 2;
const STEPS = 140; // smoothness of the crescent's edge

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgba = (h: string, a: number) => {
  const c = hex(h);
  return `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;
};

const STYLE = `
.hh-root{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;}
.hh-full{position:fixed;inset:0;z-index:60;
  background:radial-gradient(circle max(75vw,75vh) at 50% 50%,#0a3a6a 0%,#03234c 55%,#011329 100%);}
.hh-canvas{display:block;}
.hh-tag{position:absolute;left:0;right:0;bottom:11%;padding:0 20px;text-align:center;
  font-family:'Marcellus',Georgia,'Times New Roman',serif;font-size:13px;letter-spacing:.34em;text-transform:uppercase;
  color:rgba(225,248,255,.78);}
`;

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number };

export const HydraHaloLoader: React.FC<HydraHaloLoaderProps> = ({
  fullscreen = false,
  label = 'Loading',
  tagline = 'Where Hydration Meets Radiance',
  size,
  theme = 'auto',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const px = size ?? (fullscreen ? 240 : 120);

  useEffect(() => {
    const cv = canvasRef.current;
    const ctx = cv ? cv.getContext('2d') : null;
    if (!cv || !ctx) return;
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const S = Math.round(px * dpr);
    cv.width = S;
    cv.height = S;

    const palette = (): Palette => {
      if (theme === 'dark') return DARK;
      if (theme === 'light') return LIGHT;
      if (fullscreen) return DARK;
      return document.documentElement.classList.contains('dark') ? DARK : LIGHT;
    };

    const glowDot = (x: number, y: number, r: number, col: string, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(col, a));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    };

    let sparks: Spark[] = [];
    let last: number | null = null;
    let raf = 0;

    const draw = (t: number, withSparks: boolean) => {
      const P = palette();
      const cx = S / 2;
      const cy = S / 2;
      const R = S * 0.28;
      /* the crescent's head turns with a gentle push and pull; its length breathes */
      const head = t * 2.1 + 0.55 * Math.sin(t * 1.25);
      const span = TAU * (0.74 + 0.1 * Math.sin(t * 1.1));

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, S, S);
      ctx.globalCompositeOperation = P.comp;

      /* soft aqua glow */
      glowDot(cx, cy, R * 1.5, P.aqua, 0.12 * P.k);

      /* the crescent: thickest in the middle, tapering to both ends */
      const crescent = (mul: number) => {
        const th = (u: number) => R * 0.12 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.7) * (mul / 2);
        ctx.beginPath();
        for (let i = 0; i <= STEPS; i++) {
          const u = i / STEPS;
          const ang = head - span * (1 - u);
          const w = th(u);
          ctx.lineTo(cx + Math.cos(ang) * (R + w), cy + Math.sin(ang) * (R + w));
        }
        for (let i = STEPS; i >= 0; i--) {
          const u = i / STEPS;
          const ang = head - span * (1 - u);
          const w = th(u);
          ctx.lineTo(cx + Math.cos(ang) * (R - w), cy + Math.sin(ang) * (R - w));
        }
        ctx.closePath();
      };
      /* colour runs along the crescent: electric blue at the tail to aqua/white at the head */
      const along = (c1: string, c2: string, a1: number, a2: number): string | CanvasGradient => {
        if (typeof ctx.createConicGradient !== 'function') return rgba(c2, a2);
        const g = ctx.createConicGradient(head - span, cx, cy);
        const f = span / TAU;
        g.addColorStop(0, rgba(c1, 0));
        g.addColorStop(f * 0.45, rgba(c1, a1));
        g.addColorStop(f * 0.85, rgba(c2, a2));
        g.addColorStop(f, rgba(c2, a2 * 0.6));
        g.addColorStop(Math.min(1, f + 0.001), rgba(c2, 0));
        return g;
      };
      const layers: [number, string, string, number, number][] = [
        [3.4, P.elec, P.aqua, 0.07, 0.1], // wide glow
        [1, P.elec, P.aquaL, 0.35, 0.55], // body
        [0.3, P.aquaL, P.core, 0.7, 1], // bright core
      ];
      for (const [mul, c1, c2, a1, a2] of layers) {
        crescent(mul);
        ctx.fillStyle = along(c1, c2, a1 * P.k, a2 * P.k);
        ctx.fill();
      }

      /* thin inner arc turning the other way, and a short outer arc */
      ctx.lineWidth = Math.max(1, 1.1 * dpr);
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.84, -t * 1.3, -t * 1.3 + TAU * 0.42);
      ctx.strokeStyle = rgba(P.sky, 0.35 * P.k);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.12, t * 0.9 + 2, t * 0.9 + 2 + TAU * 0.18);
      ctx.strokeStyle = rgba(P.sky2, 0.25 * P.k);
      ctx.stroke();

      /* sparks of light shed from the brightest part of the crescent */
      if (!withSparks) return;
      const dt = last === null ? 0 : Math.min(0.05, t - last);
      last = t;
      if (dt > 0) {
        for (let i = 0; i < 2; i++) {
          const u = 0.45 + Math.random() * 0.4;
          const a = head - span * (1 - u);
          const sp = S * 0.05;
          sparks.push({
            x: cx + Math.cos(a) * R,
            y: cy + Math.sin(a) * R,
            vx: (Math.cos(a) * 0.3 - Math.sin(a)) * sp * (0.4 + Math.random()),
            vy: (Math.sin(a) * 0.3 + Math.cos(a)) * sp * (0.4 + Math.random()),
            life: 0,
            max: 0.9 + Math.random() * 0.8,
          });
        }
      }
      sparks = sparks.filter((p) => (p.life += dt) < p.max);
      for (const p of sparks) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        glowDot(p.x, p.y, 2.4 * dpr, P.aquaL, (1 - p.life / p.max) * 0.8 * P.k);
      }
    };

    if (reduce) {
      draw(1.2, false);
      if (theme === 'auto' && !fullscreen && typeof MutationObserver !== 'undefined') {
        const mo = new MutationObserver(() => draw(1.2, false));
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => mo.disconnect();
      }
      return;
    }
    const t0 = performance.now();
    const loop = (now: number) => {
      draw((now - t0) / 1000, true);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [px, theme, fullscreen]);

  return (
    <div
      className={`hh-root ${fullscreen ? 'hh-full' : 'min-h-[60vh] w-full'}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <style>{STYLE}</style>
      <canvas ref={canvasRef} className="hh-canvas" style={{ width: px, height: px }} aria-hidden="true" />
      {fullscreen && tagline ? <span className="hh-tag" aria-hidden="true">{tagline}</span> : null}
      <span className="sr-only">{label}…</span>
    </div>
  );
};

export default HydraHaloLoader;
