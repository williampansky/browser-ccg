import { useEffect, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { isPhoneScreen, isPortraitForced } from './use-is-phone';

/** The browser's window size lags these events, so measure after a pause. */
const SETTLE_MS = 250;

const overlay: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '2rem',
  textAlign: 'center',
  fontSize: '1.25rem',
  color: '#fff',
  background: 'rgb(20 22 32 / 97%)',
};

/**
 * Asks a phone held upright to turn sideways. Renders nothing elsewhere. The
 * board itself scales with the window, so there is no viewport tag to set.
 */
export const RotatePrompt = (): ReactElement | null => {
  const [isUpright, setIsUpright] = useState(false);

  useEffect(() => {
    const apply = (): void => {
      const isPortrait = window.matchMedia('(orientation: portrait)').matches;
      setIsUpright(isPhoneScreen() && isPortrait);
    };

    let timer: ReturnType<typeof setTimeout> | undefined;
    const applyWhenSettled = (): void => {
      clearTimeout(timer);
      timer = setTimeout(apply, SETTLE_MS);
    };

    apply();
    window.addEventListener('orientationchange', applyWhenSettled);
    window.addEventListener('resize', applyWhenSettled);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('orientationchange', applyWhenSettled);
      window.removeEventListener('resize', applyWhenSettled);
    };
  }, []);

  // The upright layout (`?device=phone-portrait`) is meant to be seen.
  if (!isUpright || isPortraitForced()) return null;

  return (
    <div role="alert" style={overlay}>
      Turn your phone sideways to play.
    </div>
  );
};
