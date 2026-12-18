import React, { useEffect, useState } from 'react';

/**
 * Lightweight fallback for route transitions and auth checks.
 *
 * The full-screen Hydra water/wave animation (see HydraLoader) is reserved for
 * the very first website open. For page-to-page navigation we do NOT want that
 * heavy animation flashing on every navlink click:
 *
 *  - Fast / cached navigation: the lazy chunk resolves within `delay` ms, so
 *    nothing is ever shown — the switch feels instant, with no loader flash.
 *  - Slow network: once `delay` passes and the page is still loading, a minimal
 *    CSS-only brand spinner appears so the user knows something is happening.
 *
 * Deliberately no canvas / WebGL here, so route changes stay cheap.
 */
interface RouteFallbackProps {
  /** ms to wait before showing the spinner; fast loads finish first and show nothing */
  delay?: number;
  label?: string;
}

export const RouteFallback: React.FC<RouteFallbackProps> = ({ delay = 400, label = 'Loading' }) => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setShow(true), delay);
    return () => window.clearTimeout(id);
  }, [delay]);

  if (!show) return null;

  return (
    <div
      className="min-h-[60vh] w-full flex items-center justify-center bg-[#FAF8F5]"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="h-10 w-10 rounded-full border-[3px] border-[#13382B]/15 border-t-[#13382B] animate-spin motion-reduce:animate-none" />
      <span className="sr-only">{label}…</span>
    </div>
  );
};

export default RouteFallback;
