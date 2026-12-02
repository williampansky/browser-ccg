/**
 * The cards and the minions and weapons hero skills create, keyed by ID. The
 * base cards are the ones that can be in a deck; the hero tokens are the
 * ones that are created by hero skills and are not in a deck.
 */

import {
  loadHsCards,
  playablePool,
  primePool,
  withHeroTokens,
} from '../../engine';

/**
 * Every card, loaded once here so the tooltips and the board share the same
 * data instead of loading it twice.
 */
export const { cards, byId: baseById } = loadHsCards();

/** The cards plus the minions and weapons hero skills create. */
export const byId = withHeroTokens(baseById);
export const pool = playablePool(cards);
export const prime = primePool(cards);
