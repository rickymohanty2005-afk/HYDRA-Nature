/**
 * Deterministic, 60/120fps-safe smooth scrolling utilities.
 *
 * Native `window.scrollTo({ behavior: 'smooth' })` varies across browsers,
 * cannot be cancelled cleanly, and conflicts with CSS `scroll-snap-type`
 * and `html { scroll-behavior: smooth }`. Using rAF + `behavior: 'instant'`
 * gives consistent, buttery transitions with exact pixel landing.
 */

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Jumps immediately to `top` without triggering CSS `scroll-behavior: smooth`.
 */
export const scrollToInstant = (top: number): void => {
  if (typeof window === 'undefined') return;
  const html = document.documentElement;
  const prevBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  try {
    window.scrollTo({ top, left: 0, behavior: 'instant' as ScrollBehavior });
  } catch {
    window.scrollTo(0, top);
  }
  html.style.scrollBehavior = prevBehavior;
};

/* Smooth ease-in-out cubic curve for full-viewport transitions */
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export interface SmoothScrollOptions {
  /** Duration in ms (default 620) */
  duration?: number;
  /** Called once the scroll reaches the target cleanly */
  onComplete?: () => void;
  /** Called if the scroll is cancelled before completion */
  onCancel?: () => void;
}

let activeRaf = 0;
let activeCancelCb: (() => void) | null = null;

/**
 * Cancels any in-flight `smoothScrollTo` animation.
 */
export const cancelSmoothScroll = (): void => {
  if (activeRaf) {
    cancelAnimationFrame(activeRaf);
    activeRaf = 0;
  }
  if (activeCancelCb) {
    const cb = activeCancelCb;
    activeCancelCb = null;
    cb();
  }
};

/**
 * Smoothly animates `window.scrollY` to `targetY`.
 * Respects `prefers-reduced-motion` (jumps instantly).
 */
export const smoothScrollTo = (
  targetY: number,
  options: SmoothScrollOptions = {}
): void => {
  if (typeof window === 'undefined') return;

  cancelSmoothScroll();

  const { duration = 620, onComplete, onCancel } = options;
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const clampedTarget = Math.max(0, Math.min(maxY, Math.round(targetY)));
  const startY = window.scrollY;
  const delta = clampedTarget - startY;

  if (Math.abs(delta) < 1 || prefersReducedMotion() || duration <= 0) {
    scrollToInstant(clampedTarget);
    onComplete?.();
    return;
  }

  const startTime = performance.now();
  const html = document.documentElement;
  const prevBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';

  const restoreBehavior = () => {
    html.style.scrollBehavior = prevBehavior;
  };

  activeCancelCb = () => {
    restoreBehavior();
    onCancel?.();
  };

  const step = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = easeInOutCubic(progress);
    const nextY = startY + delta * eased;

    window.scrollTo(0, nextY);

    if (progress < 1) {
      activeRaf = requestAnimationFrame(step);
    } else {
      activeRaf = 0;
      activeCancelCb = null;
      window.scrollTo(0, clampedTarget);
      restoreBehavior();
      onComplete?.();
    }
  };

  activeRaf = requestAnimationFrame(step);
};
