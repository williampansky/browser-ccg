import { Action, TargetRef } from '../../../engine';

/**
 * The target of an action, if it has one.
 * e.g. PlayCard, Attack, WeaponAttack, HeroSkill
 */
export const targetOf = (a: Action): TargetRef | undefined => {
  const isAttackCard = a.type === 'Attack';
  const isHeroSkill = a.type === 'HeroSkill';
  const isPlayCard = a.type === 'PlayCard';
  const isWeaponAttack = a.type === 'WeaponAttack';

  return isPlayCard || isAttackCard || isWeaponAttack || isHeroSkill
    ? a.target
    : undefined;
};
