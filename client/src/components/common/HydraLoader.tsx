import React from 'react';

/**
 * HydraLoader — the brand loading animation for route/chunk transitions.
 *
 * Matches the instant splash in index.html ("Where Hydration Meets Radiance"):
 * a water droplet with a rising liquid wave, expanding ripples and a soft
 * radiance glow. Uses the brand palette, is dark-mode aware (via the `.dark`
 * class on <html>) and respects prefers-reduced-motion.
 *
 * Pass `fullscreen` for a centered overlay that fills the viewport, or leave it
 * off for the default in-flow block used as a Suspense fallback.
 */
interface HydraLoaderProps {
  fullscreen?: boolean;
  label?: string;
}

const STYLE = `
.hl-root{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;}
.hl-full{position:fixed;inset:0;z-index:60;background:rgba(250,248,245,.86);backdrop-filter:blur(4px);}
.dark .hl-full{background:rgba(10,10,12,.86);}
.hl-stage{position:relative;width:128px;height:150px;display:flex;align-items:center;justify-content:center;}
.hl-ripple{position:absolute;top:52%;left:50%;width:88px;height:88px;margin:-44px 0 0 -44px;border-radius:50%;border:1.5px solid rgba(133,206,209,.55);transform:scale(.3);opacity:0;animation:hlRipple 3s cubic-bezier(.2,.6,.2,1) infinite;}
.hl-ripple:nth-child(2){animation-delay:1s;}
.hl-ripple:nth-child(3){animation-delay:2s;}
.dark .hl-ripple{border-color:rgba(133,206,209,.4);}
.hl-glow{position:absolute;top:52%;left:50%;width:116px;height:116px;margin:-58px 0 0 -58px;border-radius:50%;background:radial-gradient(circle,rgba(133,206,209,.42) 0%,rgba(133,206,209,0) 68%);filter:blur(3px);animation:hlBreathe 3s ease-in-out infinite;}
.hl-drop{position:relative;width:78px;height:98px;animation:hlFloat 3s ease-in-out infinite;filter:drop-shadow(0 8px 14px rgba(19,56,43,.14));}
.dark .hl-drop{filter:drop-shadow(0 8px 16px rgba(0,0,0,.5));}
.hl-drop svg{width:100%;height:100%;display:block;overflow:visible;}
.hl-empty{fill:#E8F6F6;}
.dark .hl-empty{fill:#10242a;}
.hl-outline{stroke:#6FBEC2;stroke-width:2.6;}
.dark .hl-outline{stroke:#85CED1;}
.hl-water{animation:hlLevel 3s ease-in-out infinite;}
.hl-wave{animation:hlWave 2.4s linear infinite;}
.hl-wave-b{animation-duration:3.4s;animation-direction:reverse;}
.hl-shine{fill:rgba(255,255,255,.55);}
@keyframes hlRipple{0%{transform:scale(.32);opacity:0;}14%{opacity:.9;}100%{transform:scale(1.5);opacity:0;}}
@keyframes hlBreathe{0%,100%{transform:scale(.88);opacity:.6;}50%{transform:scale(1.08);opacity:1;}}
@keyframes hlFloat{0%,100%{transform:translateY(0);}50%{transform:translateY(-6px);}}
@keyframes hlLevel{0%,100%{transform:translateY(5px);}50%{transform:translateY(-3px);}}
@keyframes hlWave{to{transform:translateX(-120px);}}
@media (prefers-reduced-motion: reduce){
.hl-ripple,.hl-glow,.hl-drop,.hl-water,.hl-wave{animation:none;}
.hl-glow{opacity:.8;transform:scale(1);}
}
`;

const DropArt: React.FC = () => (
  <div className="hl-stage">
    <span className="hl-ripple" />
    <span className="hl-ripple" />
    <span className="hl-ripple" />
    <span className="hl-glow" />
    <div className="hl-drop">
      <svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <clipPath id="hlDropClip">
            <path d="M60 6 C 92 54 106 72 106 98 A 46 46 0 1 1 14 98 C 14 72 28 54 60 6 Z" />
          </clipPath>
          <linearGradient id="hlWaterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9FE0E2" />
            <stop offset="1" stopColor="#6FBEC2" />
          </linearGradient>
        </defs>
        <g clipPath="url(#hlDropClip)">
          <rect className="hl-empty" x="0" y="0" width="120" height="150" />
          <g className="hl-water">
            <path className="hl-wave hl-wave-a" fill="url(#hlWaterGrad)"
              d="M-120 70 q30 -9 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 V150 H-120 Z" />
            <path className="hl-wave hl-wave-b" fill="#85CED1" opacity="0.5"
              d="M-120 72 q30 9 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 V150 H-120 Z" />
          </g>
          <ellipse className="hl-shine" cx="42" cy="56" rx="9" ry="15" transform="rotate(-24 42 56)" />
        </g>
        <path className="hl-outline" fill="none"
          d="M60 6 C 92 54 106 72 106 98 A 46 46 0 1 1 14 98 C 14 72 28 54 60 6 Z" />
      </svg>
    </div>
  </div>
);

export const HydraLoader: React.FC<HydraLoaderProps> = ({ fullscreen = false, label = 'Loading' }) => (
  <div
    className={`hl-root ${fullscreen ? 'hl-full' : 'min-h-[60vh] w-full'}`}
    role="status"
    aria-live="polite"
    aria-label={label}
  >
    <style>{STYLE}</style>
    <DropArt />
    <span className="sr-only">{label}…</span>
  </div>
);

export default HydraLoader;
