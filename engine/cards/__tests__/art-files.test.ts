import fs from 'fs';
import path from 'path';
import core from '../../../data/core.json';
import prime from '../../../data/prime.json';
import entourage from '../../../data/entourage.json';

// The card art folders must match the CURRENT card data. The rebuild reassigned
// card ids, and for a while SET_CORE kept `-DECK` / `-MINION` images
// (and some token art) from the old zone game, which showed a different card
// than the `-CARD` art.
//
// The `-MINION` images there now are new ones, named without the set
// prefix like PRIME's.
//
// The board still draws minions from `-CARD`.

const dir = (set: string) => {
  return path.join(__dirname, '../../../public/images/sets', set);
};
const files = (set: string) => {
  // Finder's .DS_Store is not art
  return fs.readdirSync(dir(set)).filter((f) => !f.startsWith('.'));
};
const ids = (rows: { id: string }[], prefix: string) => {
  return rows.map((r) => r.id).filter((id) => id.startsWith(prefix));
};

interface ActiveCore {
  id: string;
  active?: boolean;
}
interface ActivePrime extends ActiveCore {
  name?: string;
}

describe('SET_CORE art', () => {
  // A card switched off in Airtable (CORE_109) needs no art
  const activeCore = (core as ActiveCore[]).filter((c) => c.active);
  const coreIds = ids(activeCore, 'CORE_');
  const allCoreIds = ids(core as { id: string }[], 'CORE_');
  const tokenIds = ids(entourage as { id: string }[], 'CORE_');
  const have = new Set(files('SET_CORE'));

  it('every CORE card has its -CARD art and its -DECK strip', () => {
    for (const id of coreIds) {
      const n = id.slice('CORE_'.length);
      expect([
        id,
        have.has(`${n}-CARD.jpg`),
        have.has(`${n}-DECK.jpg`),
      ]).toEqual([id, true, true]);
    }
  });
  it('has no file for a card that is not in the data (old zone-game leftovers)', () => {
    const known = new Set([...allCoreIds, ...tokenIds]);
    const strays = Array.from(have).filter((f) => {
      return !known.has(`CORE_${f.split('-')[0]}`);
    });
    expect(strays).toEqual([]);
  });
  it('names -MINION images like the other art (`012a-MINION.jpg`, no CORE_ prefix)', () => {
    expect(
      Array.from(have).filter((f) => {
        return f.endsWith('-MINION.jpg') && f.startsWith('CORE_');
      }),
    ).toEqual([]);
  });
});

describe('SET_PRIME art', () => {
  it('every named, active PRIME card has -CARD art, and nothing in the folder belongs to no card', () => {
    const have = new Set(files('SET_PRIME'));

    const noArtYet: string[] = [
      'PRIME_105',
      'PRIME_107',
      'PRIME_115',
      'PRIME_183',
      'PRIME_214',
      'PRIME_242',
      'PRIME_251',
      'PRIME_251a',
      'PRIME_252',
      'PRIME_252a',
      'PRIME_253',
      'PRIME_253a',
      'PRIME_254',
      'PRIME_254a',
      'PRIME_274',
      'PRIME_277',
      'PRIME_278',
    ];

    for (const c of (prime as ActivePrime[]).filter((c) => {
      return c.name && c.active && !noArtYet.includes(c.id);
    })) {
      const expected = have.has(`${c.id.slice('PRIME_'.length)}-CARD.jpg`);
      expect([c.id, expected]).toEqual([c.id, true]);
    }

    const knownSet = new Set([
      ...ids(prime as { id: string }[], 'PRIME_'),
      ...ids(entourage as { id: string }[], 'PRIME_'),
    ]);
    const results = Array.from(have).filter((f) => {
      return !knownSet.has(`PRIME_${f.split('-')[0]}`);
    });

    expect(results).toEqual([]);
  });
});
