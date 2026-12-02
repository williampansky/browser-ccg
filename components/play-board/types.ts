import { Action, MinionInstance, PlayerId } from '../../engine';

//
// INTERFACES
//

/**
 * A Ghost is a minion that is in the process of dying, but has not yet been
 * removed from the board. This is used to allow the death animation to play
 * before the minion is removed from the board.
 */
export interface Ghost {
  /** ms to wait before dying: an attack's killing blow has to land first */
  delay: number;
  index: number;
  key: number;
  m: MinionInstance;
  owner: PlayerId;
}

//
// TYPES
//

/** A key type for determining the current game's mode */
export type Mode = 'ai' | 'hotseat' | 'online';

/**
 * A PlayAction is an Action that is a PlayCard action. This is used to
 * determine if the current action is a PlayCard action, which is important for
 * determining if the player can play a card or not.
 */
export type PlayAction = Extract<Action, { type: 'PlayCard' }>;

/**
 * A Selection is a type that represents the different ways a player can select
 * a card or minion on the board. It can be a hand selection, a minion selection,
 * a hero selection, or a skill selection.
 */
export type Selection =
  | { kind: 'hand'; index: number; choice?: number }
  | { kind: 'minion'; id: number }
  | { kind: 'hero' }
  | { kind: 'skill'; index: number };
