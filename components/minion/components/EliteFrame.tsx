import styles from '../minion.module.scss';

/**
 * A frame that sits behind elite minions to visually distinguish them
 */
export const EliteFrame = () => {
  return (
    <img
      alt=""
      className={styles.eliteFrame}
      draggable={false}
      src="/images/minion-frames/MYTHIC.png"
    />
  );
};
