import { defineCard } from '../define-card';

// PRIME_053 Glimmermoth: "Your first minion each turn costs 1 less" (the
// first one played from hand; it does not discount itself, as it is not on the
// board yet)
export default defineCard('PRIME_053', () => ({
  costMods: [
    {
      affects: (card) => card.type === 'minion',
      when: ({ state, owner }) => {
        return state.players[owner].lastMinionPlayedOnTurn !== state.turn;
      },
      delta: -1,
    },
  ],
}));
