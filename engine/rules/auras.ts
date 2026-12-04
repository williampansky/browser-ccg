import type { Draft } from 'immer';
import type { CardCatalog } from '../cards/types';
import { getCardDef } from '../definitions';
import type { DefLookup } from '../definitions/define-card';
import type { GameState, MinionInstance, PlayerId } from '../state/types';
import { minionDef } from './minion';

/**
 * Recomputes every aura. Each minion remembers how much Attack its auras
 * currently give it
 * (`auraAttack`, already included in `attack`) and whether its Rush is on loan
 * (`auraRush`); this
 * works out what they should be now and applies only the difference. So an aura
 * vanishes cleanly
 * when its minion dies or moves out of reach, without touching buffs. Call
 * inside `produce`.
 */
export const recomputeAuras = (
  g: Draft<GameState>,
  catalog: CardCatalog,
  defs: DefLookup = getCardDef,
): void => {
  const players: PlayerId[] = ['0', '1'];
  const sources = players.flatMap((owner) =>
    g.players[owner].board.flatMap((source, index) => {
      const auras = minionDef(source, catalog, defs)?.auras;
      return auras ? [{ owner, source, index, auras }] : [];
    }),
  );

  for (const owner of players) {
    g.players[owner].board.forEach((target, targetIndex) => {
      let attack = 0;
      let rush = false;
      for (const s of sources) {
        if (s.source === target) continue;
        const sameSide = s.owner === owner;
        const distance = sameSide ? Math.abs(s.index - targetIndex) : Infinity;
        const targetRace = catalog.get(target.cardId)?.race;
        for (const aura of s.auras) {
          if (
            !aura.affects({
              source: s.source,
              target,
              sameSide,
              distance,
              targetRace,
            })
          )
            continue;
          attack += aura.attack ?? 0;
          rush = rush || !!aura.rush;
        }
      }
      const own = minionDef(target, catalog, defs)?.selfAura?.({
        minion: target,
        state: g as GameState,
        owner,
        base: target.attack - target.auraAttack,
      });
      attack += own?.attack ?? 0;
      rush = rush || !!own?.rush;
      const double = !!own?.doubleAttack;
      if (double && !target.keywords.doubleAttack) {
        target.keywords.doubleAttack = true;
        target.auraDouble = true;
      } else if (!double && target.auraDouble) {
        target.keywords.doubleAttack = false;
        target.auraDouble = false;
      }
      target.attack += attack - target.auraAttack;
      target.auraAttack = attack;
      if (rush && !target.keywords.rush) {
        target.keywords.rush = true;
        target.auraRush = true;
      } else if (!rush && target.auraRush) {
        target.keywords.rush = false;
        target.auraRush = false;
      }
    });
  }
};

/**
 * The Spell Damage a player's spells get: each minion's own plus whatever
 * neighbouring auras lend it. Worked out on demand, since it only matters
 * at the moment a spell or hero skill resolves.
 */
export const boardSpellDamage = (
  board: MinionInstance[],
  catalog: CardCatalog,
  defs: DefLookup = getCardDef,
): number => {
  return board.reduce((total, target, targetIndex) => {
    const own = minionDef(target, catalog, defs)?.spellDamage ?? 0;
    const targetRace = catalog.get(target.cardId)?.race;
    const lent = board.reduce((sum, source, sourceIndex) => {
      if (source === target) return sum;
      const auras = minionDef(source, catalog, defs)?.auras ?? [];
      const distance = Math.abs(sourceIndex - targetIndex);
      const context = { source, target, sameSide: true, distance, targetRace };
      return auras.reduce((auraSum, aura) => {
        if (!aura.affects(context)) return auraSum;
        return auraSum + (aura.spellDamage ?? 0);
      }, sum);
    }, 0);
    return total + own + lent;
  }, 0);
};
