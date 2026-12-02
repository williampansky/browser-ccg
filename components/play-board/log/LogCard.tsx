import { Card } from '../../../engine';
import { useTip } from '../hooks/useTip';
import { LogCardTrigger } from '../log-card-trigger';
import { logCardByName, tipByName } from '../utils/card-tips';
import styles from '../play-board.module.scss';

/**
 * A card name in the log: hover for its text; right-click (or a click, if the
 * player chose that) for the collection's big view.
 */
export const LogCard = ({
  color,
  name,
  onInspect,
  trigger,
}: {
  color?: string;
  name: string;
  onInspect: (card: Card) => void;
  trigger: LogCardTrigger;
}) => {
  const { handlers, node } = useTip(tipByName.get(name));
  const open = (e: React.MouseEvent) => {
    const card = logCardByName(name);
    if (!card) return;
    e.preventDefault();
    handlers.onMouseLeave();
    onInspect(card);
  };

  return (
    <strong
      className={styles.logCard}
      style={color ? ({ '--who': color } as React.CSSProperties) : undefined}
      {...handlers}
      onClick={trigger === 'click' ? open : undefined}
      onContextMenu={trigger === 'rightClick' ? open : undefined}
    >
      {name}
      {node}
    </strong>
  );
};
