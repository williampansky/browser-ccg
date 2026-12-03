import { PlayerId } from '../../engine';
import { LogSample } from './sample-log';

/**
 * Layout-lab mode (the /board-lab page): no AI and no turn clock, a fixed seed
 * (so decks and hands are the same every game), and the
 * boards and energy follow these props live instead of restarting the game.
 */
export interface LabProps {
  boards: Record<PlayerId, string[]>;
  energy: Record<PlayerId, number | undefined>;
  /** Whose turn it is (the toggle in the lab); unset leaves the game's own */
  active?: PlayerId;
  /**
   * Replay the cast popup (a sample spell) on a loop so its overlay knobs can
   * be tuned: whose cast it looks like
   */
  castPreview?: PlayerId;
  /**
   * Hold the end-of-game overlay and banner on the board, as a win or a loss
   * (the confetti fires when it turns on)
   */
  endPreview?: 'win' | 'loss';
  /** How full the timer bar looks (%), since the lab has no turn clock */
  timerPct?: number;
  /**
   * Make the energy bar blink as if a card were picked: the orbs it would
   * spend, or all of them red (cannot afford)
   */
  /**
   * Show the green play overlays without picking a card: the board zone and
   * landing gap (a minion), or the cast area (a spell)
   */
  overlayPreview?: 'minion' | 'minion-hot' | 'spell' | 'spell-hot';
  blinkPreview?: 'spend' | 'red';
  /**
   * Hold this card of your hand (1 = leftmost) in its hover look, so the hover
   * knobs can be tuned without the pointer
   */
  handHover?: number;
  /**
   * Hold the pick dialog open with a sample "choose one" card, so its knobs
   * (`lcm...`) can be tuned
   */
  choosePreview?: boolean;
  /**
   * Treat Combo as on, so the Flow glow on hand cards can be tuned without
   * playing a card first
   */
  flowPreview?: boolean;
  /** Replace the log with a sample (the lab's log test lines) */
  logSample?: LogSample;
}
