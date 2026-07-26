import { useEffect, useState } from 'react';

/*
 * The export contains zero @media queries — responsiveness was expressed only
 * as three hand-drawn artboard widths (1440 / 834 / 390) sitting side by side
 * on one canvas. These breakpoints are authored fresh from those widths.
 *
 * Layout itself is handled in CSS. This hook exists only for the cases where
 * the tier changes *which component tree renders* rather than how it looks —
 * sidebar vs. top bar vs. bottom tabs, and drawer vs. full-screen panel.
 */
export const BREAKPOINTS = {
  tablet: 834,
  desktop: 1280,
};

function read() {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width >= BREAKPOINTS.desktop) return 'desktop';
  if (width >= BREAKPOINTS.tablet) return 'tablet';
  return 'mobile';
}

export function useBreakpoint() {
  const [breakpoint, setBreakpoint] = useState(read);

  useEffect(() => {
    const onResize = () => setBreakpoint(read());
    window.addEventListener('resize', onResize);
    // Width can differ between first render and mount (scrollbars, restore).
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return breakpoint;
}
