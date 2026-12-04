import { defineCard, on } from '../define-card';
import { destroy } from '../../effects/primitives';
import { randomOtherMinions } from '../../effects/selectors';

// Chance that the random kill aims at the enemy's side.
const ENEMY_BIAS_PERCENT = 60;

// PRIME_249: "Whenever you play a card, destroy a Random minion" (any minion
// on either side, never itself; any card from hand, a Mystery included)
export default defineCard('PRIME_249', () => {
  const kill = [destroy(randomOtherMinions(1, ENEMY_BIAS_PERCENT))];
  return {
    triggers: [
      on('CardPlayed', { when: (e, c) => e.player === c.owner, do: kill }),
      on('MinionPlayed', {
        when: (e, c) => e.player === c.owner && e.instanceId !== c.selfId,
        do: kill,
      }),
      on('WeaponEquipped', { when: (e, c) => e.player === c.owner, do: kill }),
    ],
  };
});
