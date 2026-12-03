import { GameState, getHero, PlayerId } from "../../../engine";

/**
 * "{playerName} as Zeus" for the start-of-game log line; empty without a hero
 */
export const logHeroName = (s: GameState, p: PlayerId) => {
  const hero = getHero(s.players[p].hero?.id);
  return hero ? ` as ${hero.name}` : '';
};