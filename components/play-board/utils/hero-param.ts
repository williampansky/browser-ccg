import { currentHeroKey } from '../../../engine/heroes/classes';

/**
 * A `?h0=` value in its current form (an old hero key is its class key).
 */
export const heroParam = (value: string | null): string | null => {
  return value ? currentHeroKey(value) : value;
};
