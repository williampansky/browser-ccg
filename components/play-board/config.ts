import { PlayerId } from "../../engine";
import { TargetLineStyle } from "./target-line";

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
 * The gap between one attacker and the next when "Attack hero" swings all
 */
const NUKE_STAGGER_MS = 320;

/**
 * How long the AI's aiming arrow shows before a targeted action happens.
 */
const AI_AIM_MS = 1100;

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
  NUKE_STAGGER_MS,
  TARGET_LINE_STYLE,
};
