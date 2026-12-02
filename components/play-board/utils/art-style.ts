import { artBackground } from '../card-face-model';

/**
 * The art of a card (`artBackground`: art, then `fallbackId`'s art, then
 * PLACEHOLDER.jpg when a file is missing).
 */
export const artStyle = (
  id?: string,
  fallbackId?: string,
): React.CSSProperties => {
  return {
    backgroundImage: artBackground(id, fallbackId),
  };
};
