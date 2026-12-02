import { byId } from '../setup';
import { DebugSetup } from '../debug-setup';
import { heroParam } from './hero-param';
import { MAX_HAND, PlayerId } from '../../../engine';

/**
 * Debug URL params for /play (read on every new game):
 * - `?first=0|1` picks who goes first (Player 1 = 0)
 * - `?p0=CORE_045,CORE_051` and `?p1=...` put those cards in that player's
 *    opening hand (in hand order)
 * - `?b0=CORE_027,...` and `?b1=...` put ready minions on that player's board
 * - `?w0=CORE_076` and `?w1=...` equip a weapon
 * - `?hn0=9` and `?hn1=...` deal that player exactly that many cards
 *    (0-10, the rest come from or go back to the deck)
 * - `?e0=10` and `?e1=...` set that player's energy (current and total, 0-10)
 * - `?h0=WIZARD` and `?h1=...` pick a hero by class (or `none`)
 */
export const debugParams = (): {
  first?: PlayerId;
  hands: Record<PlayerId, string[]>;
  handSize: Record<PlayerId, number | undefined>;
  setup: DebugSetup;
  heroes: Record<PlayerId, string | null>;
} => {
  const q = new URLSearchParams(
    typeof window === 'undefined' ? '' : window.location.search,
  );

  const list = (k: string) => {
    return (q.get(k) ?? '')
      .split(',')
      .map((x) => x.trim())
      .filter((id) => byId.has(id));
  };

  const f = q.get('first');
  const count = (k: string) => {
    const n = parseInt(q.get(k) ?? '', 10);
    return Number.isNaN(n) ? undefined : Math.min(MAX_HAND, Math.max(0, n));
  };

  const weapon = (k: string) => list(k)[0];
  const energy = (k: string) => {
    const n = parseInt(q.get(k) ?? '', 10);
    return Number.isNaN(n) ? undefined : Math.min(10, Math.max(0, n));
  };

  return {
    first: f === '0' || f === '1' ? f : undefined,
    hands: { '0': list('p0'), '1': list('p1') },
    handSize: { '0': count('hn0'), '1': count('hn1') },
    heroes: { '0': heroParam(q.get('h0')), '1': heroParam(q.get('h1')) },
    setup: {
      boards: { '0': list('b0'), '1': list('b1') },
      weapons: { '0': weapon('w0'), '1': weapon('w1') },
      energy: { '0': energy('e0'), '1': energy('e1') },
    },
  };
};
