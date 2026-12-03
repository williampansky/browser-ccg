import { Mechanics } from './mechanics.enums';

/**
 * Enum values for the `Card.race`
 */
export enum CardRace {
  Android = 'ANDROID',
  Creature = 'CREATURE',
  Demon = 'DEMONIC',
  Dragon = 'DRAGON',
  Element = 'ELEMENT',
  Idol = 'IDOL',
  Location = 'LOCATION',
  None = 'NONE',
  Pirate = 'PIRATE',
  Sprite = 'SPRITE',
}

/**
 * Enum values for the `Card.rarity`
 */
export enum CardRarity {
  Common = 'COMMON',
  Free = 'FREE',
  Golden = 'GOLDEN',
  Mythic = 'MYTHIC',
  Remarkable = 'REMARKABLE',
  Superior = 'SUPERIOR',
}

/**
 * Enum values for the `Card.set`
 */
export enum CardSet {
  Core = 'Core',
  Prime = 'Prime',
}

/**
 * Enum values for the `Card.type`
 */
export enum CardType {
  Card = 'CARD',
  Minion = 'MINION',
  Spell = 'SPELL',
  Weapon = 'WEAPON',
}

/**
 * Enum values for `Card.mechanicsContext`
 */
export enum CardMechanicsContext {
  AddCard = Mechanics.AddCard,
  Boon = Mechanics.Boon,
  Buff = Mechanics.Buff,
  Damage = Mechanics.Damage,
  Debuff = Mechanics.Debuff,
  Destroy = Mechanics.Destroy,
  Disable = Mechanics.Disable,
  Discard = Mechanics.Discard,
  Equip = Mechanics.Equip,
  Heal = Mechanics.Heal,
  None = Mechanics.None,
  SetValue = Mechanics.SetValue,
  Summon = Mechanics.Summon,
}

/**
 * Enum values for `Card.mechanicsSide`
 */
export enum CardMechanicsSide {
  Both = 'BOTH',
  None = 'NONE',
  Player = 'PLAYER',
  Opponent = 'OPPONENT',
}
