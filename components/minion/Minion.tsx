import { useState } from 'react';

import type { Card, MinionInstance } from '../../engine';
import cx from '../../utils/cx';
import { FloatDelta } from '../play-board/FloatDelta';
import { statTone, statusBadges } from '../play-board/minion-model';
import type { StatusBadge } from '../play-board/minion-model';
import { useImpactDelayed } from '../play-board/use-impact-delayed';

import { Badges } from './components/Badges';
import { Doomed } from './components/Doomed';
import { EliteFrame } from './components/EliteFrame';
import {
  GuardShieldPngBg,
  GuardShieldPngFg,
} from './components/GuardShieldPng';
import { Hidden } from './components/Hidden';
import { Oval } from './components/Oval';
import { StatAttack } from './components/StatAttack';
import { StatHealth } from './components/StatHealth';
import { minionConfig } from './minion.config';
import { useHurtFlash } from './minion.utils';

import styles from './minion.module.scss';

/**
 * What a minion on the board looks like, ported from hsclone's `MinionV2`: an
 * oval portrait of the card's art, a sword badge for Attack at the bottom left
 * and a shield badge for Health at the bottom right (Health turns orange when
 * damaged). Keywords change the drawing: Guard is a steel shield behind the
 * oval, Bubble a ring around it, Concealed a veil over it. The rest are small
 * icons along the top. The button around it (selection, aim and drag states)
 * lives in PlayBoard; this is only the picture.
 */

const IS_GUARD_PNG = minionConfig.guardVariant === 'png';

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
  const hideRush = () => setRushGone(true);
  const isFadedRush = (badge: StatusBadge): boolean => {
    const isRush = badge.kind === 'rush';
    return isRush && badge.fades === true && rushGone;
  };

  const badges = statusBadges(m, turn, sick).filter(
    (badge) => !isFadedRush(badge),
  );
  const hasBadges = badges.length > 0;
  const isElite = card?.elite === true;
  const isPlainCard = card?.elite === false;
  const hasGuardFg = m.keywords.guard && isPlainCard && IS_GUARD_PNG;
  const attackTone = statTone(m.attack, card?.attack);
  const healthStatTone = statTone(shownHealth, card?.health);
  const healthTone = shownHealth < m.maxHealth ? 'down' : healthStatTone;

  return (
    <>
      <span className={styles.dust} aria-hidden="true" />
      <FloatDelta value={m.health} />

      {/* Everything that is part of the minion's body shakes as one piece. */}
      <span className={cx(styles.body, hurt ? styles.shake : '')}>
        {isElite && <EliteFrame />}
        {m.keywords.guard && <GuardShieldPngBg />}
        <Oval doomed={doomed} m={m} />
        {doomed && <Doomed />}
        {m.keywords.hidden && <Hidden />}
        {m.keywords.bubble && <span className={styles.bubble} />}
        {hasBadges && <Badges badges={badges} onFadeEnd={hideRush} />}
        {hasGuardFg && <GuardShieldPngFg />}
        <StatAttack tone={attackTone} value={m.attack} />
        <StatHealth tone={healthTone} value={shownHealth} />
        <span className={styles.caption}>{card?.name ?? m.cardId}</span>
      </span>
    </>
  );
};
