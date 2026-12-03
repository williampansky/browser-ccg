import React, { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Card } from '../../engine';
import { Button } from '../ui';
import { CardFace } from './CardFace';
import styles from './hand-tray.module.scss';

/** Width of the face-up cards in the stack on the board. */
const STACK_CARD_WIDTH = 110;

/** Width of a card in the tray's scrolling row. */
const TRAY_CARD_WIDTH = 120;

/** Width of the card in the large, centred view. */
const LARGE_CARD_WIDTH = 260;

/** How many cards peek out from behind the top card of the stack. */
const PEEK_COUNT = 2;

/**
 * How far behind the top card this one sits. The newest card (last in the
 * hand) is on top at 0; cards deeper than PEEK_COUNT hide at the last offset.
 */
const peekDepth = (index: number, total: number): number =>
  Math.min(total - 1 - index, PEEK_COUNT);

export interface HandTrayCard {
  card: Card;
  /** The cost to show (after discounts). */
  cost: number;
  isPlayable: boolean;
}

/**
 * The hand on a phone held upright: a stack of your cards (face up, they are
 * yours) with a count. One tap opens a tray, a row of the whole hand that
 * scrolls sideways; tapping a card there shows it large in the centre, with a
 * Play button that hands over to the board's normal play flow.
 */
export const HandTray = ({
  cards,
  isOver,
  onPlay,
  spellDamage,
}: {
  cards: HandTrayCard[];
  isOver: boolean;
  /** Plays (or selects, to aim) the hand card at this index. */
  onPlay: (index: number) => void;
  spellDamage: number;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);

  const close = (): void => {
    setViewing(null);
    setIsOpen(false);
  };

  // The newest card is on the right, so the row opens scrolled to the end.
  // Stable, so re-renders (viewing a card) do not jump the scroll back.
  const scrollToEnd = useCallback((row: HTMLDivElement | null): void => {
    if (row) row.scrollLeft = row.scrollWidth;
  }, []);

  const viewed = viewing === null ? undefined : cards[viewing];

  const playViewed = (): void => {
    if (viewing === null) return;
    const index = viewing;

    close();
    onPlay(index);
  };

  const overlay = isOpen && (
    <div className={styles.backdrop} onClick={viewed ? undefined : close}>
      <div className={styles.tray} onClick={(e) => e.stopPropagation()}>
        <div className={styles.trayHead}>
          <span>Your hand ({cards.length})</span>
          <button
            type="button"
            aria-label="Close hand"
            className={styles.close}
            onClick={close}
          >
            ✕
          </button>
        </div>
        <div className={styles.row} ref={scrollToEnd}>
          {cards.map((entry, index) => (
            <button
              key={index}
              type="button"
              className={styles.rowCard}
              data-playable={entry.isPlayable}
              onClick={() => setViewing(index)}
            >
              <CardFace
                card={entry.card}
                cost={entry.cost}
                spellDamage={spellDamage}
                width={TRAY_CARD_WIDTH}
              />
            </button>
          ))}
        </div>
      </div>
      {viewed && (
        <div className={styles.large} onClick={() => setViewing(null)}>
          <div onClick={(e) => e.stopPropagation()}>
            <CardFace
              card={viewed.card}
              cost={viewed.cost}
              spellDamage={spellDamage}
              width={LARGE_CARD_WIDTH}
            />
          </div>
          <div
            className={styles.largeButtons}
            onClick={(e) => e.stopPropagation()}
          >
            <Button onClick={() => setViewing(null)}>Back</Button>
            <Button
              disabled={isOver || !viewed.isPlayable}
              onClick={playViewed}
            >
              Play
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <button
        type="button"
        className={styles.stack}
        aria-label={`Open your hand, ${cards.length} cards`}
        onClick={() => setIsOpen(true)}
        disabled={cards.length === 0}
      >
        {cards.map((entry, index) => (
          <span
            key={index}
            className={styles.peek}
            style={{ ['--peek' as string]: peekDepth(index, cards.length) }}
          >
            <CardFace
              card={entry.card}
              cost={entry.cost}
              spellDamage={spellDamage}
              width={STACK_CARD_WIDTH}
            />
          </span>
        ))}
        <span className={styles.count}>{cards.length}</span>
      </button>
      {overlay && createPortal(overlay, document.body)}
    </>
  );
};
