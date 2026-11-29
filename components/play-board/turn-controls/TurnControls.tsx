import styles from './turn-controls.module.scss';
import { EndTurnButton } from '../end-turn-button';
import { AttackHeroButton } from '../attack-hero-button';
import { loadProfile } from '../../player-profile/profile';

interface Props {
  a11y: boolean;
  canNukeHero: boolean;
  endTurnDisabled: boolean;
  myTurn: boolean;
  onAttackHeroClick: () => void;
  onEndTurnClick: () => void;
}

export const TurnControls = ({
  a11y,
  canNukeHero,
  endTurnDisabled,
  myTurn,
  onAttackHeroClick,
  onEndTurnClick,
}: Props) => {
  const { theme } = loadProfile();
  
  return (
    <div className={styles.buttonGroup}>
      <div className={styles.endTurnWrapper}>
        <EndTurnButton
          a11y={a11y}
          color={theme}
          disabled={endTurnDisabled}
          myTurn={myTurn}
          onClick={onEndTurnClick}
        />
      </div>

      <div
        className={`${styles.slideWrapper} ${canNukeHero ? styles.open : ''}`}
      >
        <div className={styles.slideInner}>
          <AttackHeroButton a11y={a11y} color={theme} onClick={onAttackHeroClick} />
        </div>
      </div>
    </div>
  );
};
