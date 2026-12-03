import { Action, PlayerId } from '../../../engine';

/**
 * The element key an action starts from (a minion, a skill socket, a hero).
 */
export const aimSource = (action: Action, owner: PlayerId): string => {
  if (action.type === 'Attack') return `m${action.attackerId}`;
  if (action.type === 'HeroSkill') return `s${owner}-${action.skill}`;

  return `h${owner}`;
};
