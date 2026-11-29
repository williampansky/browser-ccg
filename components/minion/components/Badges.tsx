import { cx } from '../../../utils';
import { StatusBadge } from '../../play-board/minion-model';
import { minionConfig } from '../minion.config';
import styles from '../minion.module.scss';

const GLYPHS = minionConfig.glyphs;

interface Props {
  badges: StatusBadge[];
  /** Called when a fading badge finishes fading out */
  onFadeEnd: () => void;
}

/**
 * WIP; a list of badges on top of the minion to visually designate state to
 * the player about certain interactions.
 */
export const Badges = ({ badges, onFadeEnd }: Props) => {
  return (
    <span className={styles.badges}>
      {badges.map((b) => {
        const classNames = cx(
          styles.badge,
          styles[`badge_${b.kind}`],
          b.fades ? styles.badgeFade : '',
        );

        return (
          <span
            aria-label={b.label}
            className={classNames}
            key={b.kind}
            onAnimationEnd={b.fades ? onFadeEnd : undefined}
            title={b.label}
          >
            {GLYPHS[b.kind]}
          </span>
        );
      })}
    </span>
  );
};
