import { useEffect, useRef, useState } from 'react';
import { getImpactMs } from '../play-board/motion';
import { minionConfig } from './minion.config';

const SHAKE_MS = minionConfig.shakeMs;

/**
 * True while the minion shakes after its Health goes down (hsclone's "was
 * attacked"): from the drop until the shake, which waits for the attacker's
 * strike, has run. A hero's slam lands later than a minion's lunge, so the
 * wait is read from `getImpactMs()` each time.
 */
export const useHurtFlash = (health: number): boolean => {
  const last = useRef(health);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const before = last.current;
    last.current = health;
    if (health >= before) return;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), getImpactMs() + SHAKE_MS);
    return () => clearTimeout(t);
  }, [health]);

  return flash;
};
