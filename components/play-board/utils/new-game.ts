import { applyDebugSetup } from '../debug-setup';
import { byId, cards, pool, prime } from '../setup';
import { debugParams } from './debug-params';
import { loadDecks } from '../../deck-builder/deck-storage';
import { loadHeroChoices, resolveHero } from '../hero-choice';
import { produce } from 'immer';
import {
  Card,
  classCardsFor,
  createGame,
  createSeededRng,
  GameState,
  PlayerId,
  Rng,
} from '../../../engine';
import {
  aiDeckChoice,
  loadChoices,
  resolveDeck,
  savedDeckHero,
} from '../deck-choice';

/**
 * Creates a new game state, with decks and heroes chosen for each player.
 * 
 * @param vsAi Whether the second player is an AI (true) or a human (false).
 * @param seed Optional seed for the random number generator.
 */
export const newGame = (
  vsAi: boolean,
  seed?: number,
): {
  state: GameState;
  rng: Rng;
  decks: Record<PlayerId, string[]>;
  first: PlayerId;
  deckNames: Record<PlayerId, string>;
} => {
  const rng = createSeededRng(seed ?? Date.now() % 2147483647);
  const choices = loadChoices();
  const saved = loadDecks(byId);

  /** The AI never plays a saved deck: it gets a random one. */
  const deckChoices = {
    '0': choices['0'],
    '1': vsAi ? aiDeckChoice() : choices['1'],
  };

  const dbg = debugParams();
  const heroChoices = loadHeroChoices();

  // The hero comes first, because its class decides which class cards its
  // deck may draw. A saved deck with its own hero brings it along; otherwise
  // the picker's hero is used.
  const heroKeys = {
    '0': resolveHero(
      dbg.heroes['0'] ??
        savedDeckHero(deckChoices['0'], saved) ??
        heroChoices['0'],
      rng,
    ),
    '1': resolveHero(
      dbg.heroes['1'] ??
        savedDeckHero(deckChoices['1'], saved) ??
        heroChoices['1'],
      rng,
    ),
  };

  const classCardsOf = (hero?: string): Card[] => {
    return hero ? classCardsFor(cards, hero) : [];
  };

  const p0 = resolveDeck(
    deckChoices['0'],
    pool,
    saved,
    rng,
    prime,
    classCardsOf(heroKeys['0']),
    heroKeys['0'],
  );

  const p1 = resolveDeck(
    deckChoices['1'],
    pool,
    saved,
    rng,
    prime,
    classCardsOf(heroKeys['1']),
    heroKeys['1'],
  );

  const decks = { '0': p0.cards, '1': p1.cards };
  const randomFirst: PlayerId = rng.int(2) === 0 ? '0' : '1';
  const first: PlayerId = dbg.first ?? randomFirst;

  let state = createGame(
    {
      decks,
      firstPlayer: first,
      secondPlayerBonusCard: 'GAME_001',
      heroes: { '0': heroKeys['0'], '1': heroKeys['1'] },
    },
    rng,
  );

  state = produce(state, (g) => {
    (['0', '1'] as PlayerId[]).forEach((p) => {
      const me = g.players[p];
      dbg.hands[p].forEach((cardId, i) => {
        if (i >= me.hand.length) return;
        /**
         * Swap with a copy still in the deck when there is one (keeps the deck
         * tracker honest); else overwrite the slot.
         */
        const inDeck = me.deck.findIndex((c) => c.cardId === cardId);
        if (inDeck >= 0) me.deck[inDeck].cardId = me.hand[i].cardId;
        me.hand[i].cardId = cardId;
      });
    });
  });

  // `?hn0=` / `?hn1=`: a hand of exactly that many cards, taken from the top of
  // the deck or put back on it.
  state = produce(state, (g) => {
    (['0', '1'] as PlayerId[]).forEach((p) => {
      const want = dbg.handSize[p];
      if (want === undefined) return;
      const me = g.players[p];
      while (me.hand.length < want && me.deck.length > 0)
        me.hand.push(me.deck.shift()!);
      while (me.hand.length > want) me.deck.unshift(me.hand.pop()!);
    });
  });

  state = applyDebugSetup(state, dbg.setup, byId);

  return {
    state,
    rng,
    decks,
    first,
    deckNames: { '0': p0.name, '1': p1.name },
  };
};
