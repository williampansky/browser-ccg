import { Card, heroes, skillCard } from '../../../engine';
import { cards } from '../setup';
import { plain } from './plain';

/**
 * Hero skills by name, as cards: so the log can show their tooltip and open
 * their big view like any card's.
 */
export const skillCardByName = new Map(
  heroes().flatMap((hero) => {
    return hero.skills.map((skill) => {
      return [skill.name, skillCard(hero.id, skill)] as const;
    });
  }),
);

/**
 * Does this card have attack and health stats? (Minions and weapons do.)
 */
const hasStats = (card: Card): boolean => {
  return card.type === 'minion' || card.type === 'weapon';
};

/**
 * Does this card have a race? (Minions do.)
 */
const hasRace = (card: Card): boolean => {
  return Boolean(card.race) && card.race !== 'NONE';
};

/**
 * A tooltip for a card: "Card name (cost) type: text". Hero skills are treated
 * as cards so the log can show their tooltip and open their big view like any
 * card's.
 */
const cardTip = (card: Card): string => {
  const { attack, cost, health, name = '', race, raceName, text } = card;
  const stats = hasStats(card) ? ` ${attack}/${health}` : '';
  const raceLabel = hasRace(card)
    ? ` ${(raceName ?? race ?? '').toLowerCase()}`
    : '';

  return `${name} (${cost})${stats}${raceLabel}: ${plain(text)}`;
};

/**
 * Tooltips for cards and hero skills: "Card name (cost) type: text". Hero
 * skills are treated as cards so the log can show their tooltip and open their
 * big view like any card's.
 */
export const tipByName = new Map<string, string>([
  ...cards.map((card) => [card.name ?? '', cardTip(card)] as const),
  ...Array.from(skillCardByName).map(([name, card]) => {
    return [
      name,
      `${name} (${card.cost}) hero skill: ${plain(card.text)}`,
    ] as const;
  }),
]);

/**
 * A card (or hero skill) by the name the log prints.
 */
export const logCardByName = (name: string): Card | undefined => {
  return cards.find((card) => card.name === name) ?? skillCardByName.get(name);
};
