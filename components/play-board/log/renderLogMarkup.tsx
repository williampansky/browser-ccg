import { LogCard } from './LogCard';
import { logName } from '../../player-profile/profile';
import { LogRenderProps } from './types';
import styles from '../play-board.module.scss';

/**
 * Log markup (`**Player 1**`, `__0|Card__`) as styled text.
 */
export const renderLogMarkup = (text: string, props: LogRenderProps) => {
  const { colors, myName, onInspect, trigger } = props;
  return text.split(/(\*\*.+?\*\*|__.+?__)/g).map((part, i) => {
    if (part.startsWith('**')) {
      const player = part.slice(2, -2);
      const side = player === 'Player 1' ? '0' : '1';
      return (
        <strong
          key={i}
          className={side === '0' ? styles.logMe : styles.logFoe}
          style={{ color: colors[side] }}
        >
          {logName(player, myName)}
        </strong>
      );
    }

    if (part.startsWith('__')) {
      const [first, rest] = part.slice(2, -2).split('|');
      const owner = rest === undefined ? undefined : first;
      const name = rest ?? first;
      return (
        <LogCard
          key={i}
          color={owner === '0' || owner === '1' ? colors[owner] : undefined}
          name={name}
          onInspect={onInspect}
          trigger={trigger}
        />
      );
    }

    return part;
  });
};
