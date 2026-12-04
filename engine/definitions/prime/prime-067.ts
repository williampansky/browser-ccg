import { defineCard } from '../define-card';
import { opponentOf } from '../../rules/lookup';
import { buff, stealEnemyMystery } from '../../effects/primitives';
import { self } from '../../effects/selectors';
import type { Effect } from '../../effects/types';

const STEAL_ATTACK = 3;
const STEAL_HEALTH = 2;
const MISS_PENALTY = -1;

/** Runs `hit` if the enemy has a Mystery (taking it first), else `miss`. */
const stealOr =
  (hit: Effect, miss: Effect): Effect =>
  (ctx) => {
    const foe = ctx.g.players[opponentOf(ctx.caster)];
    const hasMystery = Boolean(foe.mystery);
    if (hasMystery) {
      stealEnemyMystery()(ctx);
      hit(ctx);
    } else {
      miss(ctx);
    }
  };

// PRIME_067, On Play effect: steal the enemy's active Mystery and gain +3/+2;
// with none to steal, this minion loses 1/1 instead.
export default defineCard('PRIME_067', () => ({
  onPlay: [
    stealOr(
      buff(self(), STEAL_ATTACK, STEAL_HEALTH),
      buff(self(), MISS_PENALTY, MISS_PENALTY),
    ),
  ],
}));
