import styles from './elite-frame.module.scss';

/**
 * A frame that sits behind elite minions to visually distinguish them
 */
export const EliteFrame = () => {
  return (
    <img
      alt=""
      className={styles.frame}
      draggable={false}
      src="/images/minion-frames/MYTHIC.png"
    />
  );
};
