import cx from '../../../utils/cx';
import type { StatTone } from '../../play-board/minion-model';
import styles from '../minion.module.scss';

interface Props {
  tone: StatTone;
  value: number;
}

export const StatAttack = ({ tone, value }: Props) => {
  const classNames = cx(styles.stat, styles.attack, styles[`tone_${tone}`]);

  return (
    <span aria-label={`Attack ${value}`} className={classNames}>
      <img src="/images/ui/stat-attack.png" alt="" draggable={false} />
      <b>{value}</b>
    </span>
  );
};
