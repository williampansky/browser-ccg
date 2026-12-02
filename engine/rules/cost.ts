import type { Card, CardCatalog } from '../cards/types';
import { getCardDef } from '../definitions';
import type { DefLookup } from '../definitions/define-card';
import type { GameState, PlayerId } from '../state/types';
import { minionDef } from './minion';

/**
 * What `player` pays to play `card` right now: the printed cost, changed by the
 * card's own rule (`ownCost`) and by
 * `costMods` on that player's minions. All changes add up; a net reduction
 * stops at the highest floor among the
 * reducing rules, but never raises a card above its printed cost (so "not less
 * than 1" leaves a 0-cost card at 0).
 * Never below 0.
 */
export const effectiveCost = (
  state: GameState,
  player: PlayerId,
  card: Card,
  catalog: CardCatalog,
  defs: DefLookup = getCardDef,
  /**
   * A cost change carried by this particular copy of the card
   * (`CardInstance.costDelta`)
   */
  copyDelta = 0,
): number => {
  const me = state.players[player];
  if (defs(card)?.mystery && me.mysteryFreeOnTurn === state.turn) return 0;
  if (card.type === 'spell' && me.freeSpellsOnTurn === state.turn) return 0;
  let delta =
    (defs(card)?.ownCost?.({ state, owner: player }) ?? 0) + copyDelta;
  if (card.type === 'spell' && me.spellDiscount?.turn === state.turn)
    delta -= me.spellDiscount.amount;
  let floor = 0;
  for (const m of state.players[player].board) {
    for (const mod of minionDef(m, catalog, defs)?.costMods ?? []) {
      if (!mod.affects(card)) continue;
      if (mod.when && !mod.when({ state, owner: player })) continue;
      delta += mod.delta;
      if (mod.delta < 0) floor = Math.max(floor, mod.floor ?? 0);
    }
  }
  if (delta === 0) return card.cost;
  return Math.max(
    0,
    delta < 0
      ? Math.max(card.cost + delta, Math.min(card.cost, floor))
      : card.cost + delta,
  );
};
