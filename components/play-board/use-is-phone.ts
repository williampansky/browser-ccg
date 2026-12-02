import { useEffect, useState } from 'react';

/** The browser's window size lags these events, so measure after a pause. */
const SETTLE_MS = 250;

/** A screen whose short side is under this is a phone, not a tablet. */
export const PHONE_MAX_SHORT_SIDE = 700;

/** `?device=phone` pretends to be a phone. */
export const PHONE_PARAM = 'device';

/** `?device=phone-portrait` pretends to be a phone held upright. */
export const PORTRAIT_DEVICE = 'phone-portrait';

/** Whether the URL asks for the upright phone layout (the lab's portrait sizes). */
export const isPortraitForced = (): boolean =>
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get(PHONE_PARAM) ===
    PORTRAIT_DEVICE;

export const isPhoneScreen = (): boolean => {
  const { width, height } = window.screen;

  return Math.min(width, height) < PHONE_MAX_SHORT_SIDE;
};

const detect = (): boolean => {
  const isForced = new URLSearchParams(window.location.search).get(PHONE_PARAM);

  return (
    isForced === 'phone' || isForced === PORTRAIT_DEVICE || isPhoneScreen()
  );
};

/**
 * Whether this is a phone (a short physical screen), or null until it has been
 * measured. The layout waits for the answer so a phone never flashes the desktop
 * layout.
 */
export const useIsPhone = (): boolean | null => {
  const [isOnPhone, setIsOnPhone] = useState<boolean | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measure = (): void => setIsOnPhone(detect());
    const settle = (): void => {
      clearTimeout(timer);
      timer = setTimeout(measure, SETTLE_MS);
    };
    measure();
    window.addEventListener('resize', settle);
    window.addEventListener('orientationchange', settle);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', settle);
      window.removeEventListener('orientationchange', settle);
    };
  }, []);

  return isOnPhone;
};
