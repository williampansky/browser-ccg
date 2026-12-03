import { useEffect, useState } from 'react';

/** The browser's window size lags these events, so measure after a pause. */
const SETTLE_MS = 250;

/** A screen whose short side is under this is a phone, not a tablet. */
export const PHONE_MAX_SHORT_SIDE = 700;

/** `?device=phone` pretends to be a phone. */
export const PHONE_PARAM = 'device';

/** `?device=phone-portrait` pretends to be a phone held upright. */
export const PORTRAIT_DEVICE = 'phone-portrait';

const PORTRAIT_KEY = 'ccg-portrait-phone';

/** Whether the player ticked the lobby's upright phone layout box. */
export const loadPortraitPref = (): boolean => {
  try {
    return window.localStorage.getItem(PORTRAIT_KEY) === '1';
  } catch {
    return false;
  }
};

export const savePortraitPref = (isOn: boolean): void => {
  try {
    window.localStorage.setItem(PORTRAIT_KEY, isOn ? '1' : '0');
  } catch {
    /* storage blocked: the choice is just not remembered */
  }
};

const isPortraitUrl = (): boolean =>
  new URLSearchParams(window.location.search).get(PHONE_PARAM) ===
  PORTRAIT_DEVICE;

/**
 * Whether the upright phone layout is on: the URL asks for it (the lab's
 * portrait sizes), or a phone has the lobby box ticked.
 */
export const isPortraitForced = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (isPortraitUrl()) return true;

  return loadPortraitPref() && isPhoneScreen();
};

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
