/**
 * Spell effects (Pixi layer, projectiles, flashes) are on; `?fx=off` stops them.
 */
export const spellFxOn = (): boolean => {
  return new URLSearchParams(window.location.search).get('fx') !== 'off';
};
