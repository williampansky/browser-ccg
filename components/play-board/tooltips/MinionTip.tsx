import { Card, MinionInstance } from '../../../engine';
import { playBoardConfig } from '../config';
import { useTip } from '../hooks/useTip';
import { tipByName } from '../utils/card-tips';

interface MinionTipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  card?: Card;
  m: MinionInstance;
  nodeRef?: React.Ref<HTMLButtonElement>;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  quiet?: boolean;
}

/**
 * A board minion: hovering shows its printed card next to its current stats.
 */
export const MinionTip = ({
  card,
  children,
  className,
  m,
  nodeRef,
  onClick,
  quiet,
  ...rest
}: MinionTipProps) => {
  // The printed card text is used for the tooltip. If the card is not found
  // in the tipByName map, it falls back to using the card's name and text.
  const printed = card
    ? (tipByName.get(card.name ?? '') ??
      [card.name, card.text].filter(Boolean).join('\n'))
    : undefined;

  // The useTip hook is used to create a tooltip for the minion. It takes the
  // printed card text, the position of the tooltip, whether it should be quiet,
  // and the delay before showing the tooltip.
  const { handlers, node } = useTip(
    printed && `${printed}\nNow: ${m.attack}/${m.health} (max ${m.maxHealth})`,
    'right',
    quiet,
    playBoardConfig.MINION_TIP_DELAY_MS,
  );

  // The component returns a button element that wraps the minion's children
  // and the tooltip node. It spreads any additional props onto the button,
  // sets up event handlers for mouse enter and leave to show and hide the
  // tooltip, and calls any provided onClick handler when the button is clicked.
  return (
    <button
      {...rest}
      ref={nodeRef}
      type="button"
      className={className}
      onClick={onClick}
      onMouseEnter={(e) => {
        handlers.onMouseEnter(e);
        rest.onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        handlers.onMouseLeave();
        rest.onMouseLeave?.(e);
      }}
    >
      {children}
      {node}
    </button>
  );
};
