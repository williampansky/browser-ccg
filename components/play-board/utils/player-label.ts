import { Mode } from '../types';
import { playBoardConfig } from '../config';
import { PlayerId } from '../../../engine';

/**
 * What a player is called on the board: your own name for Player 1, "Player 2"
 * (and "(AI)" against the bot) for the other seat.
 */
export const playerLabel = (p: PlayerId, mode: Mode, myName: string) => {
  const isAiMode = mode === 'ai';
  const isPlayer = p === '0';
  const isAiOpponent = isAiMode && p === playBoardConfig.AI_PLAYER;

  return isPlayer ? myName : `Player 2${isAiOpponent ? ' (AI)' : ''}`;
};
