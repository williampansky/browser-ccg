import { defineCard } from '../define-card';
import { damage, draw, grantKeyword, heal } from '../../effects/primitives';
import { chosenTarget, enemyHero, ownHero } from '../../effects/selectors';
import { friendlyMinion } from '../../effects/filters';

// PRIME_123 Maven of Renewed Spirit, Select One: "Draw 2 cards; deal 2 damage
// to the enemy hero; or heal your hero 5 and give a friendly minion Bubble"
// (primary is the damage, secondary the heal)
export default defineCard('PRIME_123', (n) => ({
  choices: [
    {
      label: 'Draw 2 cards',
      onPlay: [draw(2)],
    },
    {
      label: `Deal ${n.primary} damage to the enemy hero`,
      onPlay: [damage(enemyHero(), n.primary)],
    },
    {
      label: `Heal ${n.secondary} and give a friendly minion Bubble`,
      target: friendlyMinion(),
      onPlay: [
        heal(ownHero(), n.secondary),
        grantKeyword(chosenTarget(), 'bubble'),
      ],
    },
  ],
}));
