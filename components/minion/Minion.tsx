import { EliteFrame } from '../minion/elite-frame';
import { FloatDelta } from '../play-board/FloatDelta';
import { GuardShieldPngBg, GuardShieldPngFg, minionConfig } from '../minion';
import { minionArtBackground } from '../play-board/card-face-model';
import { statTone, statusBadges } from '../play-board/minion-model';
import { useImpactDelayed } from '../play-board/use-impact-delayed';
import { useHurtFlash } from '../minion/minion.utils';
import cx from '../../utils/cx';
import React, { useState } from 'react';
import styles from './minion.module.scss';
import type { Card, MinionInstance } from '../../engine';

/**
 * What a minion on the board looks like, ported from hsclone's `MinionV2`: an
 * oval portrait of the card's art, a sword badge for Attack
 * at the bottom left and a shield badge for Health at the bottom right (Health
 * turns orange when damaged). Keywords change the drawing:
 * Guard is a steel shield behind the oval, Bubble a ring around it, Concealed a
 * veil over it. The rest are small icons along the top.
 * The button around it (selection, aim and drag states) lives in PlayBoard;
 * this is only the picture.
 */

const GLYPHS = minionConfig.glyphs;
const GAURD_VARIANT = minionConfig.guardVariant;

interface Props {
  card?: Card;
  m: MinionInstance;
  turn: number;
  /** The viewer's own minion that cannot attack yet (summoning sickness) */
  sick: boolean;
  /** The action being aimed would kill this minion (shows a skull over it) */
  doomed?: boolean;
}

export const Minion = ({ card, m, turn, sick, doomed }: Props) => {
  const hurt = useHurtFlash(m.health);
  // The badge goes down with the shake, when the hit lands.
  const shownHealth = useImpactDelayed(m.health);
  // Stampede only matters the turn the minion came in: after that its icon
  // fades out, then stays gone.
  const [rushGone, setRushGone] = useState(false);
  const badges = statusBadges(m, turn, sick).filter(
    (b) => !(b.kind === 'rush' && b.fades && rushGone),
  );
  const attackTone = statTone(m.attack, card?.attack);
  const healthTone =
    shownHealth < m.maxHealth ? 'down' : statTone(shownHealth, card?.health);

  return (
    <>
      <span className={styles.dust} aria-hidden="true" />
      <FloatDelta value={m.health} />
      {/* Everything that is part of the minion's body shakes as one piece. */}
      <span className={cx(styles.body, hurt ? styles.shake : '')}>
        {card?.elite === true && <EliteFrame />}
        {m.keywords.guard && <GuardShieldPngBg />}
        <span
          className={cx(
            styles.oval,
            m.keywords.hidden ? styles.veiled : '',
            m.silenced ? styles.muted : '',
            doomed ? styles.doomedPortrait : '',
          )}
        >
          {/* The picture is its own layer inside the oval (which clips it), so it can scale on hover without scaling the frame. */}
          <span
            className={styles.portrait}
            style={{ backgroundImage: minionArtBackground(m.cardId) }}
          />
        </span>
        {doomed && (
          <span className={styles.doomedIcon} role="img" aria-label="Would die">
            ☠
          </span>
        )}
        {m.keywords.hidden && (
          <img
            className={styles.hiddenMark}
            src="/images/mechanics/HIDDEN.png"
            alt=""
            draggable={false}
          />
        )}
        {m.keywords.bubble && <span className={styles.bubble} />}
        {badges.length > 0 && (
          <span className={styles.badges}>
            {badges.map((b) => (
              <span
                key={b.kind}
                className={cx(
                  styles.badge,
                  styles[`badge_${b.kind}`],
                  b.fades ? styles.badgeFade : '',
                )}
                onAnimationEnd={b.fades ? () => setRushGone(true) : undefined}
                title={b.label}
                aria-label={b.label}
              >
                {GLYPHS[b.kind]}
              </span>
            ))}
          </span>
        )}
        {m.keywords.guard &&
          GAURD_VARIANT === 'png' &&
          card?.elite === false && <GuardShieldPngFg />}
        <span
          className={cx(
            styles.stat,
            styles.attack,
            styles[`tone_${attackTone}`],
          )}
          aria-label={`Attack ${m.attack}`}
        >
          <img src="/images/ui/stat-attack.png" alt="" draggable={false} />
          <b>{m.attack}</b>
        </span>
        <span
          className={cx(
            styles.stat,
            styles.health,
            styles[`tone_${healthTone}`],
          )}
          aria-label={`Health ${shownHealth}`}
        >
          <img src="/images/ui/stat-health.png" alt="" draggable={false} />
          <b>{shownHealth}</b>
        </span>
        <span className={styles.caption}>{card?.name ?? m.cardId}</span>
      </span>
    </>
  );
};
