import { useEffect, useState } from 'react';

/**
 * Tracks `prefers-reduced-motion: reduce` and viewport `< 768px` (mobile)
 * so heavy 3D WebGL scenes degrade cleanly without hurting mobile performance.
 */
export function useScenePreferences() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 767px)');

    const sync = () => {
      setPrefersReducedMotion(motionQuery.matches);
      setIsMobileViewport(mobileQuery.matches);
    };

    sync();
    motionQuery.addEventListener('change', sync);
    mobileQuery.addEventListener('change', sync);

    return () => {
      motionQuery.removeEventListener('change', sync);
      mobileQuery.removeEventListener('change', sync);
    };
  }, []);

  return {
    prefersReducedMotion,
    isMobileViewport,
    shouldRender3D: !prefersReducedMotion && !isMobileViewport,
  };
}
