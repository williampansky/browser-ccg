import styles from '../minion.module.scss';

export const Doomed = () => {
  return (
    <span aria-label="Would die" className={styles.doomedIcon} role="img">
      ☠
    </span>
  );
};
