import { Action } from "../../../engine";

/**
 * A utility function to determine if a given action is a spell hit action.
 * A spell hit action is defined as either a 'HeroSkill' or a 'PlayCard' action.
 *
 * @param action - The action to check.
 * @returns A boolean indicating whether the action is a spell hit action.
 */
export const isSpellHitAction = (action: Action): boolean => {
  return action.type === 'HeroSkill' || action.type === 'PlayCard';
};
