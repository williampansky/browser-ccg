import { defineCard } from '../define-card';
import { damage } from '../../effects/primitives';
import { allEnemyMinions } from '../../effects/selectors';

// PRIME_280 spell: "Deal 2 damage to your enemy's minions"
export default defineCard('PRIME_280', (n) => ({
  onPlay: [damage(allEnemyMinions(), n.primary)],
}));
