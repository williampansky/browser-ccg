import { PlayerId } from '../../engine';
import { FLIGHT_MS } from './motion';
import { TargetLineStyle } from './target-line';

/**
 * The PlayerId of the AI player. This is used to determine if the current
 * player is the AI or not.
 */
const AI_PLAYER: PlayerId = '1';

/**
 * The delay between the AI's turn starting and the AI making its first action.
 * This is to give the player a chance to see what the AI is doing, and to make
 * the game feel more natural.
 */
const AI_DELAY_MS = 800;

/**
 * How long the AI's aiming arrow shows before a targeted action happens.
 */
const AI_AIM_MS = 1100;

/**
 * How long a death plays before the slot is gone (see `minionDie` in
 * minion.module.scss).
 */
const DEATH_MS = 750;

/**
 * How long an untargeted card the opponent plays is shown picked first.
 */
const FOE_PICK_MS = 700;

/**
 * Width of a card in hand at full size (the hand shrinks them together when it
 * gets crowded).
 */
const HAND_CARD_WIDTH = 144;

/**
 * How many px of the tops of the cards in hand stay visible above the bottom
 * edge of the window.
 */
const HAND_PEEK = 110;

/**
 * How long the hover look stays after the pointer leaves a hover slot (ms), so
 * crossing the gap to the next slot does not flicker.
 */
const HOVER_RELEASE_MS = 70;

/**
 * The seed for the lab random number generator. This is used to make the lab
 * deterministic, so that the same seed will always produce the same lab.
 */
const LAB_SEED = 20261114;

/**
 * How long the pointer must rest on a board minion before
 * its tooltip shows (ms).
 */
const MINION_TIP_DELAY_MS = 800;

/**
 * The gap between one attacker and the next when "Attack hero" swings all
 */
const NUKE_STAGGER_MS = 320;

/**
 * Store the side split in localStorage, so it persists across page reloads. The
 * split is a fraction of the board width (0 = all Player 1, 1 = all Player 2).
 */
const SIDE_SPLIT_KEY = 'ccg.sideSplit.v1';

/**
 * The key of the summon effect in `EVENT_FX` / `SPELL_FX_VARIANTS`.
 */
const SUMMON_FX_KEY = 'summon';

/**
 * A summoned minion needs a render before its node exists.
 */
const SUMMON_RENDER_MS = 80;

/**
 * A played minion's card flies in first; the effect starts as it arrives.
 */
const SUMMON_LANDED_MS = FLIGHT_MS;

/**
 * 'curve' or 'straight'; both are supported by `targetLinePath`.
 */
const TARGET_LINE_STYLE: TargetLineStyle = 'curve';

/**
 * The configuration for the play board. This is used to determine how the play
 * board behaves, and can be used to tweak the game for different
 * modes or players.
 */
export const playBoardConfig = {
  AI_AIM_MS,
  AI_DELAY_MS,
  AI_PLAYER,
  DEATH_MS,
  FOE_PICK_MS,
  HAND_CARD_WIDTH,
  HAND_PEEK,
  HOVER_RELEASE_MS,
  LAB_SEED,
  MINION_TIP_DELAY_MS,
  NUKE_STAGGER_MS,
  SIDE_SPLIT_KEY,
  SUMMON_FX_KEY,
  SUMMON_LANDED_MS,
  SUMMON_RENDER_MS,
  TARGET_LINE_STYLE,
};
