import appConfig, { gameConfig } from '../../../app.config';
import { titleIf } from '../accessibility';
import { EndTurnColour } from '../end-turn-button/EndTurnButton';
import styles from './attack-hero-button.module.scss';

const VARIANT = appConfig.gameConfig.endTurnButtonVariant;
const a11yTitle =
  'Attack the enemy hero with every ready minion, left to right, then end your turn (Shift+Space)';

interface Props {
  a11y: boolean;
  color: EndTurnColour;
  onClick: () => void;
}

export const AttackHeroButton = ({ a11y, color, onClick }: Props) => {
  if (!gameConfig.showAttackHeroButton) {
    return null;
  }

  return (
    <>
      <button
        className={VARIANT === 'png' ? styles.pngButton : styles.button}
        data-color={color === 'red' ? 'orange' : 'red'}
        onClick={onClick}
        title={titleIf(a11y, a11yTitle)}
        type="button"
      >
        Attack hero
      </button>
      <div
        className={`${styles.button} ${VARIANT === 'png' ? styles.pngSlot : ''}`}
      >
        Attack hero
      </div>
    </>
  );
};
