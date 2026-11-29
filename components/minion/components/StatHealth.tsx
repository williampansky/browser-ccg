import cx from '../../../utils/cx';
import type { StatTone } from '../../play-board/minion-model';
import styles from '../minion.module.scss';

interface Props {
  tone: StatTone;
  value: number;
}

export const StatHealth = ({ tone, value }: Props) => {
  const classNames = cx(styles.stat, styles.health, styles[`tone_${tone}`]);

  return (
    <span aria-label={`Health ${value}`} className={classNames}>
      <img src="/images/ui/stat-health.png" alt="" draggable={false} />
      <b>{value}</b>
    </span>
  );
};
