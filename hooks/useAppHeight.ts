import { useEffect } from 'react';

/**
 * Keeps `--app-h` equal to the visible window height in pixels. Android
 * Chrome's `vh` and `dvh` units can disagree with the visible area after the
 * address bar hides or returns, so the page and the board both size from this
 * one measured value and stay in step.
 */
export default function useAppHeight(): void {
  useEffect(() => {
    const root = document.documentElement;
    const update = (): void => {
      const { innerHeight } = window;

      root.style.setProperty('--app-h', `${innerHeight}px`);
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);
}
