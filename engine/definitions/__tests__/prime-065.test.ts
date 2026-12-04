import { hero, mref, play, setup, stats } from '../../testing/real-cards';

const SPELL = 'CORE_053';
const BASE_DAMAGE = 2;
const TARGET_HEALTH = 9;

const enemyHealth = (damage: number): number => TARGET_HEALTH - damage;

describe('PRIME_065', () => {
  it('PRIME_065 gives each adjacent minion +1 Spell Damage', () => {
    const s = setup(SPELL, {
      mine: [
        [1, 4],
        [2, 5, 'PRIME_065'],
        [1, 4],
        [1, 4],
      ],
      theirs: [[1, TARGET_HEALTH]],
    });
    const r = play(s, mref(s, '1', 0)).state;
    expect(stats(r, '1')[0][1]).toBe(enemyHealth(BASE_DAMAGE + 2));
  });

  it('PRIME_065 gives nothing to itself or to minions out of reach', () => {
    const alone = setup(SPELL, {
      mine: [[2, 5, 'PRIME_065']],
      theirs: [[1, TARGET_HEALTH]],
    });
    const far = setup(SPELL, {
      mine: [
        [2, 5, 'PRIME_065'],
        [1, 4],
        [1, 4],
      ],
      theirs: [[1, TARGET_HEALTH]],
    });
    expect(stats(play(alone, mref(alone, '1', 0)).state, '1')[0][1]).toBe(
      enemyHealth(BASE_DAMAGE),
    );
    expect(stats(play(far, mref(far, '1', 0)).state, '1')[0][1]).toBe(
      enemyHealth(BASE_DAMAGE + 1),
    );
  });

  it('PRIME_065 also raises damage dealt to the hero', () => {
    const s = setup(SPELL, {
      mine: [
        [1, 4],
        [2, 5, 'PRIME_065'],
      ],
    });
    expect(play(s, hero('1')).state.players['1'].health).toBe(
      30 - (BASE_DAMAGE + 1),
    );
  });
});
