import { PlayerId } from '../../../engine';

/**
 * Returns the other player ID: if the input is '0', returns '1', and vice versa.
 */
export const otherPlayer = (p: PlayerId): PlayerId => {
  return p === '0' ? '1' : '0';
};
