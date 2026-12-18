import React, { useEffect, useState } from 'react';
import { HydraHaloLoader } from './HydraHaloLoader';

/**
 * Fallback for route transitions (NavLink navigation) and auth checks.
 *
 *  - Fast / cached navigation: the lazy chunk resolves within `delay` ms, so
 *    nothing is ever shown — the switch feels instant, with no loader.
 *  - Slow network: once `delay` passes and the page is still loading, the
 *    lightweight HydraHaloLoader ("Aqua halo") animation is shown.
 */
interface RouteFallbackProps {
  /** ms to wait before showing the animation; fast loads finish first and show nothing */
  delay?: number;
  label?: string;
  /** use full-screen overlay (e.g. outside a layout shell); defaults to in-page */
  fullscreen?: boolean;
}

export const RouteFallback: React.FC<RouteFallbackProps> = ({
  delay = 400,
  label = 'Loading',
  fullscreen = false,
}) => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setShow(true), delay);
    return () => window.clearTimeout(id);
  }, [delay]);

  if (!show) return null;

  return (
    <div style={{ animation: 'rfFadeIn 220ms ease-out both' }}>
      <style>{'@keyframes rfFadeIn{from{opacity:0}to{opacity:1}}'}</style>
      <HydraHaloLoader fullscreen={fullscreen} label={label} />
    </div>
  );
};

export default RouteFallback;
