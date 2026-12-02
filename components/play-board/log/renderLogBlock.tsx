import { cx } from '../../../utils';
import { LogLine } from '../log-line';
import { LogRenderProps } from './types';
import { renderLogMarkup } from './renderLogMarkup';
import styles from '../play-board.module.scss';

/**
 * One block of the log. A side's stripe and card colours say whose it is, so
 * the lines do not repeat the player's name.
 */
export const renderLogBlock = (
  block: LogLine[],
  props: LogRenderProps,
  isFirstTurn: boolean,
) => {
  const [head, ...results] = block;
  const side = head.actor;
  const style = {
    '--who': side ? props.colors[side] : undefined,
  } as React.CSSProperties;

  if (head.kind === 'turn' && side) {
    return (
      <div
        className={cx(styles.logTurn, isFirstTurn && styles.logTurnFirst)}
        style={style}
      >
        <span>{head.text}</span>
        {renderLogMarkup(`**Player ${Number(side) + 1}**`, props)}
      </div>
    );
  }

  if (head.kind === 'info') {
    return (
      <div className={styles.logInfo}>
        {head.icon && <span className={styles.logIcon}>{head.icon}</span>}
        <span>{renderLogMarkup(head.text, props)}</span>
      </div>
    );
  }

  return (
    <div className={styles.logBlock} style={style}>
      {[head, ...results].map((line, i) =>
        line.kind === 'action' ? (
          <div key={i} className={styles.logAction}>
            <span className={styles.logIcon}>{line.icon}</span>
            <span>{renderLogMarkup(line.text, props)}</span>
            {line.note && <em className={styles.logNote}>{line.note}</em>}
          </div>
        ) : (
          <div
            key={i}
            className={cx(styles.logEffect, styles[`tone_${line.tone}`])}
          >
            <span className={styles.logChip}>{line.amount ?? line.icon}</span>
            <span>{renderLogMarkup(line.text, props)}</span>
            {line.note && <em className={styles.logNote}>{line.note}</em>}
          </div>
        ),
      )}
    </div>
  );
};
