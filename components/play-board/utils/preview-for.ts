import { Action } from '../../../engine';
import { aimSource } from './aim-source';
import { playBoardConfig } from '../config';
import { targetOf } from './target-of';

/**
 * The preview of a move the online opponent is about to make: an arrow to its
 * target, or just the picked card in its hand for a card with no target.
 */
export const previewFor = (action: Action) => {
  const to = targetOf(action);

  if (to) {
    return {
      action,
      from: aimSource(action, '1'),
      to,
    };
  }

  if (action.type === 'PlayCard') {
    return {
      action,
      from: aimSource(action, '1'),
      holdMs: playBoardConfig.FOE_PICK_MS,
    };
  }

  return null;
};
