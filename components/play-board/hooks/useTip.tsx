import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { nudgeIntoViewport } from '../viewport-nudge';
import { createPortal } from 'react-dom';
import styles from '../play-board.module.scss';

/**
 * Instant tooltip (fixed-position, so scrolling panels can't clip it). `side`
 * is which way it opens from the element.
 * 
 * The `quiet` flag is used to suppress the tooltip when the user is in a "quiet"
 * mode (e.g. when the user is dragging a card, or when the game is in a state
 * where tooltips would be distracting).
 * 
 * The `delayMs` is used to delay the tooltip from showing, which is useful for
 * tooltips that are shown on hover, but should not show immediately (e.g. when
 * the user is hovering over a minion, but the minion is being dragged).
 * 
 * The `handlers` object contains the event handlers that should be attached to the
 * element that the tooltip is for. These handlers will manage the tooltip's
 * visibility and position.
 * 
 * The `node` is the actual tooltip element that should be rendered into the DOM.
 * It will be null if the tooltip is not currently visible.
 * 
 * The tooltip is rendered into a portal, so it will be rendered outside of the
 * normal React tree. This is necessary because the tooltip needs to be positioned
 * relative to the viewport, not relative to its parent element.
 * 
 * The tooltip will automatically adjust its position if it would be rendered
 * outside of the viewport, so that it is always fully visible.
 */
export const useTip = (
  tip: string | undefined,
  side: 'left' | 'right' = 'right',
  quiet = false,
  delayMs = 0,
) => {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const tipRef = useRef<HTMLSpanElement>(null);

  // Once drawn, slide it back inside the window if it opened past an edge.
  useLayoutEffect(() => {
    if (tipRef.current) nudgeIntoViewport(tipRef.current);
  }, [pos, tip]);

  const handlers = {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      const el = e.currentTarget;
      const show = () => {
        // measured when it shows, not when the pointer arrived
        // (a minion may have lifted since)
        const r = el.getBoundingClientRect();
        setPos({ x: side === 'right' ? r.right + 8 : r.left - 8, y: r.top });
      };

      clearTimeout(timer.current);
      if (delayMs > 0) timer.current = setTimeout(show, delayMs);
      else show();
    },

    onMouseLeave: () => {
      clearTimeout(timer.current);
      setPos(null);
    },
  };

  /**
   * Rendered into <body>: inside a minion (which is scaled while selected and
   * thrown while attacking) a fixed element
   * is positioned against that transform, not the window, and the tip landed
   * far away (playtest 2026-11-13).
   */
  const node =
    pos && tip && !quiet && typeof document !== 'undefined'
      ? createPortal(
          <span
            ref={tipRef}
            className={styles.logTip}
            style={{
              left: pos.x,
              top: pos.y,
              transform: side === 'left' ? 'translateX(-100%)' : undefined,
            }}
          >
            {tip}
          </span>,
          document.body,
        )
      : null;

  return { handlers, node };
};
