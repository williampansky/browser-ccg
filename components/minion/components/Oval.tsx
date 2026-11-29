import { cx } from '../../../utils';
import { minionArtBackground } from '../../play-board/card-face-model';
import { MinionInstance } from '../../../engine';
import styles from '../minion.module.scss';

interface Props {
  doomed?: boolean;
  m: MinionInstance;
}

/**
 * The oval containing the minion portrait
 */
export const Oval = ({ doomed, m }: Props) => {
  const classNames = cx(
    styles.oval,
    m.keywords.hidden ? styles.veiled : '',
    m.silenced ? styles.muted : '',
    doomed ? styles.doomedPortrait : '',
  );

  return (
    <span className={classNames}>
      {/* The picture is its own layer inside the oval (which clips it), so it
      can scale on hover without scaling the frame. */}
      <span
        className={styles.portrait}
        style={{ backgroundImage: minionArtBackground(m.cardId) }}
      />
    </span>
  );
};
