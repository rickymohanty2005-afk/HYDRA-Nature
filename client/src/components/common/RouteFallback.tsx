import React, { useEffect, useState } from 'react';
import { HydraLoader } from './HydraLoader';

/**
 * Fallback for route transitions and auth checks.
 *
 * The goal: the Hydra wave animation should appear on the first website open
 * and on slow page loads — but never flash on quick navigation.
 *
 *  - Fast / cached navigation: the lazy chunk resolves within `delay` ms, so
 *    nothing is ever shown — the switch feels instant, with no loader.
 *  - Slow network: once `delay` passes and the page is still loading, the full
 *    Hydra wave loading animation is shown, just like the first-open splash.
 */
interface RouteFallbackProps {
  /** ms to wait before showing the animation; fast loads finish first and show nothing */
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

  return <HydraLoader fullscreen label={label} />;
};

export default RouteFallback;
