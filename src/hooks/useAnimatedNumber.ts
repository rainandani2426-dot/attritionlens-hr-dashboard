import { useEffect, useRef, useState } from 'react';

export function useAnimatedNumber(target: number | null, durationMs = 450): number | null {
  const [display, setDisplay] = useState<number | null>(target);
  const prevRef = useRef<number>(target ?? 0);

  useEffect(() => {
    if (target === null || !Number.isFinite(target)) {
      setDisplay(null);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      prevRef.current = target;
      setDisplay(target);
      return;
    }

    const startVal = prevRef.current;
    const delta = target - startVal;
    if (Math.abs(delta) < 0.0001) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + delta * eased;
      setDisplay(next);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}
