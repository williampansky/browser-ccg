import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { gameConfig } from '../../app.config';
import type { Card } from '../../engine';
import {
  artBackground,
  faceUnit,
  fitScale,
  parseRichText,
  softenBreaks,
  textLines,
  withSpellDamageText,
  rarityStyle,
  raceLabel,
  showsStats,
  typeLabel,
} from './card-face-model';
import { skillArtFor } from './hero-images';
import fontSizeBasedOnCharacterLength from '../../utils/font-size-based-on-length';
import styles from './card-face.module.scss';
import {
  VectorEmblem,
  VectorFrame,
  VectorGem,
  VectorStat,
} from './vector-frame';

const isCardNameCurved = gameConfig.isCardNameCurved;

// useLayoutEffect warns during server rendering; the fit only matters in the
// browser.
const useIsoLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// The name box is 106 x 14 design units; the font is 10 units at scale 1.
const NAME_BOX_WIDTH = 106;
const NAME_BOX_HEIGHT = 14;
const NAME_FONT_UNITS = 10;
const NAME_BASELINE = 10.5;
const NAME_DROP_PER_LETTER = 0.1;
const NAME_MAX_DROP = 2.5;
// The flat name's 0.16em outline, in the same units.
const NAME_STROKE = 0.16 * NAME_FONT_UNITS;

// A letter is about this wide, as a fraction of the font size.
const NAME_LETTER_WIDTH = 0.5;
// Past this estimated width a name goes on two lines, as the flat one wraps.
const NAME_MAX_LINE_WIDTH = 100;
const NAME_LINE_HEIGHT = 1;

/**
 * Splits a name onto two lines at the space nearest its middle, when one line
 * would be too wide for the ribbon.
 */
function nameLines(name: string, fontSize: number): string[] {
  const estimatedWidth = name.length * fontSize * NAME_LETTER_WIDTH;
  if (estimatedWidth <= NAME_MAX_LINE_WIDTH) return [name];
  const middle = name.length / 2;
  const spaces = Array.from(name.matchAll(/ /g), (match) => match.index ?? 0);
  if (!spaces.length) return [name];
  const split = spaces.reduce((best, index) => {
    return Math.abs(index - middle) < Math.abs(best - middle) ? index : best;
  });
  return [name.slice(0, split), name.slice(split + 1)];
}

/** Whether the curved name needs two lines. */
function isNameWrapped(name: string): boolean {
  const fontSize = NAME_FONT_UNITS * fontSizeBasedOnCharacterLength(name);
  return nameLines(name, fontSize).length > 1;
}

/**
 * The name as runs of text on shallow arches (ends lower than the middle), so
 * the font's own spacing is kept. The drop at the ends grows with the number of
 * letters in the line, up to a cap. A long name wraps onto a second arch.
 */
function CurvedName({ name }: { name: string }): JSX.Element {
  const id = React.useId();
  const fontSize = NAME_FONT_UNITS * fontSizeBasedOnCharacterLength(name);
  const lines = nameLines(name, fontSize);
  const lineGap = fontSize * NAME_LINE_HEIGHT;
  return (
    <svg
      aria-label={name}
      style={{
        filter: 'drop-shadow(0 0.05em 0.14em #0005)',
        overflow: 'visible',
      }}
      viewBox={`0 0 ${NAME_BOX_WIDTH} ${NAME_BOX_HEIGHT}`}
      width="100%"
      height="100%"
    >
      {lines.map((line, index) => {
        const baseline =
          NAME_BASELINE + (index - (lines.length - 1) / 2) * lineGap;
        const drop = Math.min(
          NAME_MAX_DROP,
          line.length * NAME_DROP_PER_LETTER,
        );
        const endY = baseline + drop;
        const controlY = baseline - drop;
        const lineId = `${id}-${index}`;
        return (
          <React.Fragment key={lineId}>
            <path
              d={`M0,${endY} Q${NAME_BOX_WIDTH / 2},${controlY} ${NAME_BOX_WIDTH},${endY}`}
              fill="none"
              id={lineId}
            />
            <text
              fill="currentColor"
              fontSize={fontSize}
              paintOrder="stroke"
              stroke="#000"
              strokeLinejoin="round"
              strokeWidth={NAME_STROKE}
              style={{ WebkitTextStroke: 0 }}
              textAnchor="middle"
            >
              <textPath href={`#${lineId}`} startOffset="50%">
                {line}
              </textPath>
            </text>
          </React.Fragment>
        );
      })}
    </svg>
  );
}

interface CardFaceProps {
  card: Card;
  /**
   * How wide to draw the card, in pixels (the height follows: the frame is 1 :
   * 1.4).
   */
  width: number;
  /**
   * Override the printed attack / health (for a card whose stats are not the
   * printed ones).
   */
  attack?: number;
  health?: number;
  /**
   * Spell damage on the viewer's board: a spell's damage numbers show raised
   * (in a different colour).
   */
  spellDamage?: number;
  /**
   * What the card costs the viewer right now, if a card on the board changes it
   * (shown green when lower, red when higher).
   */
  cost?: number;
  /**
   * PROTOTYPE: draw the frame, gem, emblem and stat badges as inline SVG
   * instead of the PNG files (see `vector-frame.tsx`).
   */
  vector?: boolean;
  /**
   * A CSS `background-image` for the art, instead of the card id's own files
   * (for things that are not in `data/`, like hero skills).
   */
  art?: string;
  /**
   * Leave the cost gem's number out (a stand-in card for a choice that costs
   * nothing)
   */
  hideCost?: boolean;
  /**
   * The card's Combo ("Flow") is satisfied right now: its keyword glows and
   * the card gives a slow pulse.
   */
  isFlowOn?: boolean;
}

const FLOW_KEYWORD = /^flow:?$/i;

/** Whether a text part is the bold Flow (Combo) keyword. */
const isFlowKeyword = (part: { kind: string; text?: string }): boolean =>
  part.kind === 'strong' && FLOW_KEYWORD.test((part.text ?? '').trim());

/**
 * The framed card from `hsclone`: the art sits behind a rarity frame (a PNG
 * with a see-through window), and the cost
 * gem, name ribbon, text, type, rarity gem and attack/health badges are laid
 * over it. Everything is positioned in the
 * frame's own 178 x 250 design units, scaled by the `--u` custom property
 * (pixels per unit).
 */
export const CardFace = ({
  card,
  width,
  attack,
  health,
  spellDamage = 0,
  cost,
  vector = false,
  art,
  hideCost = false,
  isFlowOn = false,
}: CardFaceProps) => {
  const stats = showsStats(card.type);
  const label = typeLabel(card);
  const race = raceLabel(card);
  const look = rarityStyle(card.rarity);
  const html = softenBreaks(
    withSpellDamageText(
      card.richText || card.text,
      card.type === 'spell' ? spellDamage : 0,
    ),
  );

  // Shrink the description until it sits inside its box (long text wrapped to
  // five lines and ran over the badges).
  const textRef = useRef<HTMLSpanElement | null>(null);
  const isNameTwoLines = isCardNameCurved && isNameWrapped(card.name ?? '');
  useIsoLayoutEffect(() => {
    const box = textRef.current;
    const inner = box?.firstElementChild as HTMLElement | null;
    if (!box || !inner) return;
    const fit = () => {
      const cs = getComputedStyle(box);
      const availH =
        box.clientHeight -
        parseFloat(cs.paddingTop) -
        parseFloat(cs.paddingBottom);
      const availW =
        box.clientWidth -
        parseFloat(cs.paddingLeft) -
        parseFloat(cs.paddingRight);
      if (!(availH > 0)) return; // not laid out (hidden, or no layout engine): leave the text at full size
      const inBox = (s: number) => {
        box.style.setProperty('--text-scale', String(s));
        return (
          inner.offsetHeight <= availH + 0.5 &&
          inner.scrollWidth <= availW + 0.5
        );
      };
      const scale = fitScale(inBox);
      box.style.setProperty('--text-scale', String(scale));
    };
    fit();
    // The card font may still be loading on the first draw; measure again once
    // it is in.
    let cancelled = false;
    document.fonts?.ready.then(() => !cancelled && fit());
    return () => {
      cancelled = true;
    };
  }, [html, width]);
  return (
    <div
      className={`${styles.face} ${isFlowOn ? styles.flowOn : ''}`}
      style={{ ['--u' as string]: `${faceUnit(width)}px` }}
    >
      <div
        className={styles.art}
        style={{
          backgroundImage:
            art ?? skillArtFor(card.id) ?? artBackground(card.id),
        }}
      />
      {vector ? (
        <>
          <VectorFrame className={styles.frame} color={look.color} />
          {look.gem && <VectorGem className={styles.gem} color={look.color} />}
        </>
      ) : (
        <>
          <img
            className={styles.frame}
            src={`/images/frames/${look.color}.png`}
            alt=""
            draggable={false}
          />
          {look.gem && (
            <img
              className={styles.gem}
              src={`/images/ui/gem-${look.color}.png`}
              alt=""
              draggable={false}
            />
          )}
        </>
      )}

      <span
        className={`${styles.cost} ${styles.val} ${cost !== undefined && cost < card.cost ? styles.costLower : ''} ${cost !== undefined && cost > card.cost ? styles.costHigher : ''}`}
      >
        {hideCost ? '' : (cost ?? card.cost)}
      </span>
      <span className={`${styles.type} ${styles.val}`}>{label}</span>
      {race && <span className={styles.race}>{race}</span>}

      <span className={styles.emblem}>
        {vector ? (
          <VectorEmblem
            className={styles.emblemBoard}
            color={look.color}
            type={card.type}
          />
        ) : (
          <>
            <img
              className={styles.emblemIcon}
              src={`/images/ui/type-${card.type.toUpperCase()}.png`}
              alt=""
              draggable={false}
            />
            <img
              className={styles.emblemBoard}
              src="/images/ui/type-board.png"
              alt=""
              draggable={false}
            />
          </>
        )}
      </span>

      <span
        className={`${styles.name} ${styles.val} ${isNameTwoLines ? styles.nameTwoLines : ''}`}
      >
        {isCardNameCurved ? (
          <CurvedName name={card.name ?? ''} />
        ) : (
          <span
            style={{
              fontSize: `${fontSizeBasedOnCharacterLength(card.name ?? '')}em`,
            }}
          >
            {card.name}
          </span>
        )}
      </span>
      <span
        ref={textRef}
        className={`${styles.text} ${styles.val} ${stats ? styles.textStats : ''}`}
      >
        <span>
          {textLines(parseRichText(html)).map((line, li) => (
            <span key={li} className={styles.line}>
              {line.map((part, i) =>
                part.kind === 'text' ? (
                  <React.Fragment key={i}>{part.text}</React.Fragment>
                ) : part.kind === 'boost' ? (
                  <span key={i} className={styles.boost}>
                    {part.text}
                  </span>
                ) : part.kind === 'small' ? (
                  <small key={i} className={styles.small}>
                    {part.text}
                  </small>
                ) : isFlowOn && isFlowKeyword(part) ? (
                  <strong key={i} className={styles.flowKey}>
                    {part.text}
                  </strong>
                ) : (
                  React.createElement(part.kind, { key: i }, part.text)
                ),
              )}
            </span>
          ))}
        </span>
      </span>

      {stats && (
        <>
          <span className={styles.attack}>
            {vector ? (
              <VectorStat kind="attack" />
            ) : (
              <img src="/images/ui/stat-attack.png" alt="" draggable={false} />
            )}
            <b className={styles.val}>{attack ?? card.attack}</b>
          </span>
          <span className={styles.health}>
            {vector ? (
              <VectorStat kind="health" />
            ) : (
              <img src="/images/ui/stat-health.png" alt="" draggable={false} />
            )}
            <b className={styles.val}>{health ?? card.health}</b>
          </span>
        </>
      )}
    </div>
  );
};
