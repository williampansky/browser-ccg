import styles from '../minion.module.scss';

export const Hidden = () => {
  return (
    <img
      alt=""
      className={styles.hiddenMark}
      draggable={false}
      src="/images/mechanics/HIDDEN.png"
    />
  );
};
