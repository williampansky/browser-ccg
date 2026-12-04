import { defineCard } from '../define-card';

// PRIME_065: "Boon: adjacent minions have +1 Spell Damage"
export default defineCard('PRIME_065', (n) => ({
  auras: [
    {
      affects: ({ sameSide, distance }) => sameSide && distance === 1,
      spellDamage: n.primary,
    },
  ],
}));
