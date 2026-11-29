import appConfig from '../../../app.config';
import { titleIf } from '../accessibility';
import styles from './end-turn-button.module.scss';

const VARIANT = appConfig.gameConfig.endTurnButtonVariant;

export type EndTurnColour =
  | 'blue'
  | 'darkblue'
  | 'green'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'toxic'
  | 'yellow'
  | string;

export const EndTurnButton = ({
  a11y,
  color = 'orange',
  disabled,
  myTurn,
  onClick,
}: {
  a11y: boolean;
  color?: EndTurnColour;
  disabled: boolean;
  myTurn: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      className={VARIANT === 'png' ? styles.pngButton : styles.button}
      data-color={color}
      disabled={disabled}
      onClick={onClick}
      title={titleIf(a11y, 'Space')}
      type="button"
    >
      {myTurn ? 'End turn' : 'Their turn'}
    </button>
  );
};
