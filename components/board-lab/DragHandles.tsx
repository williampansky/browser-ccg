import type { ParsedUrlQuery } from 'querystring';
import { useEffect, useRef, useState } from 'react';

import { BAR, CLS, TRAY_STACK } from '../play-board/layout-css';
import { one } from './lab-model';
import { labLayout } from './lab-layout';

/**
 * One draggable thing on the board: the element it sits over and the knobs
 * (in 0.1cqw) that move and size it. `widthKey` is optional: with one width
 * knob the aspect ratio is always kept, since the height follows the width.
 */
type Target = {
  id: string;
  label: string;
  selector: string;
  /** Knobs that move it instead while it is a hero ring (figSlotRing). */
  ringScaleKey?: string;
  ringXKey?: string;
  ringYKey?: string;
  /** A scale knob (x, not 0.1cqw) the corner square drives. */
  scaleKey?: string;
  widthKey?: string;
  xKey: string;
  yKey: string;
};

const TARGETS: Target[] = [
  {
    id: 'figMe',
    label: 'Your hero',
    selector: CLS('figMe'),
    ringScaleKey: 'lrs0',
    ringXKey: 'lrx0',
    ringYKey: 'lry0',
    widthKey: 'lfw0',
    xKey: 'lfx0',
    yKey: 'lfy0',
  },
  {
    id: 'figFoe',
    label: 'Foe hero',
    selector: CLS('figFoe'),
    ringScaleKey: 'lrs1',
    ringXKey: 'lrx1',
    ringYKey: 'lry1',
    widthKey: 'lfw1',
    xKey: 'lfx1',
    yKey: 'lfy1',
  },
  {
    id: 'handMe',
    label: 'Your hand',
    selector: CLS('hand'),
    widthKey: 'lhw0',
    xKey: 'lhx0',
    yKey: 'lhy0',
  },
  {
    id: 'handFoe',
    label: 'Foe hand',
    selector: CLS('backs'),
    widthKey: 'lhw1',
    xKey: 'lhx1',
    yKey: 'lhy1',
  },
  {
    id: 'handStack',
    label: 'Portrait hand stack',
    selector: TRAY_STACK,
    scaleKey: 'lts',
    xKey: 'ltx',
    yKey: 'lty',
  },
  {
    id: 'energy',
    label: 'Energy bar',
    selector: BAR,
    scaleKey: 'les',
    xKey: 'lex',
    yKey: 'ley',
  },
];

const TABLE_SELECTOR = '[class*="play-board_table__"]';
const LOCKS_STORAGE_KEY = 'ccg.boardlab.locks';
const HANDLES_STORAGE_KEY = 'ccg.boardlab.handles';
const PERMILLE = 1000;
const MIN_WIDTH = 20;
const HANDLE_COLOR = '#7aa2ff';
const LOCKED_COLOR = '#ff9f5a';
const CORNER_SIZE = 14;

type Rect = {
  height: number;
  isRing: boolean;
  left: number;
  top: number;
  width: number;
};
const RING_CLASS = 'figSlotRing';
const SCALE_STEP = 0.05;
const MIN_SCALE = 0.3;
const DEFAULT_SCALE = 1;
type Drag = {
  mode: 'move' | 'size';
  isRing: boolean;
  startSize: number;
  startX: number;
  startY: number;
  target: Target;
  valueX: number;
  valueY: number;
};

const readRects = (): Record<string, Rect> => {
  const rects: Record<string, Rect> = {};

  TARGETS.forEach((target) => {
    const element = document.querySelector<HTMLElement>(target.selector);
    if (!element) return;

    const { height, left, top, width } = element.getBoundingClientRect();
    const isRing = element.className.includes(RING_CLASS);
    rects[target.id] = { height, isRing, left, top, width };
  });

  return rects;
};

const moveKeys = (target: Target, isRing: boolean) =>
  isRing && target.ringXKey && target.ringYKey
    ? { x: target.ringXKey, y: target.ringYKey }
    : { x: target.xKey, y: target.yKey };

const scaleKeyOf = (target: Target, isRing: boolean) =>
  isRing ? target.ringScaleKey : target.scaleKey;

const rectWidth = (target: Target): number =>
  document.querySelector<HTMLElement>(target.selector)?.offsetWidth ||
  DEFAULT_SCALE;

const sameRects = (a: Record<string, Rect>, b: Record<string, Rect>) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Drag handles over the board's geometric knobs. Dragging a handle writes the
 * same `l...` knobs the sliders do (so `npm run board` bakes them as before),
 * the corner square resizes, and the lock stops a handle from moving by
 * accident. A resize keeps the aspect ratio, as the knob is a single width.
 */
export const DragHandles = ({
  defaults,
  q,
  setParams,
}: {
  defaults: Record<string, number>;
  q: ParsedUrlQuery;
  setParams: (changes: Record<string, string | null>) => void;
}) => {
  const [rects, setRects] = useState<Record<string, Rect>>({});
  const [locks, setLocks] = useState<string[]>([]);
  const [isShown, setIsShown] = useState(true);
  const drag = useRef<Drag | null>(null);

  useEffect(() => {
    try {
      setLocks(JSON.parse(localStorage.getItem(LOCKS_STORAGE_KEY) ?? '[]'));
      setIsShown(localStorage.getItem(HANDLES_STORAGE_KEY) !== '0');
    } catch {
      /* nothing saved */
    }
  }, []);

  // The board mounts late, resizes with the window and moves as knobs change,
  // so follow it every frame and only set state when a rect really moved.
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      const next = readRects();
      setRects((old) => (sameRects(old, next) ? old : next));
      frame = requestAnimationFrame(follow);
    };
    follow();

    return () => cancelAnimationFrame(frame);
  }, []);

  const valueOf = (key: string): number => {
    const raw = one(q[key]) || labLayout()[key];
    const value = parseFloat(raw ?? '');

    return Number.isNaN(value) ? (defaults[key] ?? 0) : value;
  };

  const tableWidth = (): number =>
    document.querySelector<HTMLElement>(TABLE_SELECTOR)?.clientWidth || 1;

  const toggleLock = (id: string) => {
    const next = locks.includes(id)
      ? locks.filter((lockedId) => lockedId !== id)
      : [...locks, id];
    setLocks(next);
    localStorage.setItem(LOCKS_STORAGE_KEY, JSON.stringify(next));
  };

  const toggleShown = () => {
    localStorage.setItem(HANDLES_STORAGE_KEY, isShown ? '0' : '1');
    setIsShown(!isShown);
  };

  const start = (
    event: React.PointerEvent<HTMLDivElement>,
    target: Target,
    mode: Drag['mode'],
    rect: Rect,
  ) => {
    event.stopPropagation();
    if (locks.includes(target.id)) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const { isRing } = rect;
    const keys = moveKeys(target, isRing);
    const sizeKey = scaleKeyOf(target, isRing) ?? target.widthKey;
    drag.current = {
      isRing,
      mode,
      startSize: sizeKey ? valueOf(sizeKey) : 0,
      startX: event.clientX,
      startY: event.clientY,
      target,
      valueX: valueOf(keys.x),
      valueY: valueOf(keys.y),
    };
  };

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;

    const { isRing, mode, startSize, startX, startY, target } = current;
    const { valueX, valueY } = current;
    const toKnob = (pixels: number) =>
      Math.round((pixels * PERMILLE) / tableWidth());
    const deltaX = toKnob(event.clientX - startX);
    const deltaY = toKnob(event.clientY - startY);

    const scaleKey = scaleKeyOf(target, isRing);

    if (mode === 'size' && scaleKey) {
      const grown =
        startSize * (1 + (event.clientX - startX) / rectWidth(target));
      const steps = Math.round(grown / SCALE_STEP);
      const scale = Math.max(MIN_SCALE, steps * SCALE_STEP);
      setParams({ [scaleKey]: scale.toFixed(2) });
      return;
    }

    if (mode === 'size' && target.widthKey) {
      const width = Math.max(MIN_WIDTH, startSize + deltaX);
      setParams({ [target.widthKey]: String(width) });
      return;
    }

    const keys = moveKeys(target, isRing);
    setParams({
      [keys.x]: String(valueX + deltaX),
      [keys.y]: String(valueY + deltaY),
    });
  };

  const end = () => {
    drag.current = null;
  };

  return (
    <>
      <label
        style={{
          background: '#10131c',
          border: `1px solid ${HANDLE_COLOR}`,
          borderRadius: 6,
          bottom: 8,
          color: '#e6e9f2',
          font: '12px sans-serif',
          left: 8,
          padding: '4px 8px',
          position: 'fixed',
          zIndex: 10001,
        }}
      >
        <input checked={isShown} onChange={toggleShown} type="checkbox" /> Drag
        handles
      </label>
      {isShown &&
        TARGETS.map((target) => {
          const rect = rects[target.id];
          if (!rect) return null;

          const isLocked = locks.includes(target.id);
          const canResize =
            !!scaleKeyOf(target, rect.isRing) ||
            (!!target.widthKey && !rect.isRing);
          const color = isLocked ? LOCKED_COLOR : HANDLE_COLOR;

          return (
            <div
              key={target.id}
              onPointerCancel={end}
              onPointerDown={(event) => start(event, target, 'move', rect)}
              onPointerMove={move}
              onPointerUp={end}
              style={{
                border: `1px dashed ${color}`,
                cursor: isLocked ? 'not-allowed' : 'move',
                height: rect.height,
                left: rect.left,
                position: 'fixed',
                top: rect.top,
                touchAction: 'none',
                width: rect.width,
                zIndex: 10000,
              }}
            >
              <button
                onClick={() => toggleLock(target.id)}
                onPointerDown={(event) => event.stopPropagation()}
                style={{
                  background: color,
                  border: 0,
                  borderRadius: 3,
                  color: '#10131c',
                  cursor: 'pointer',
                  font: '11px sans-serif',
                  left: 0,
                  padding: '1px 5px',
                  position: 'absolute',
                  top: 0,
                }}
                type="button"
              >
                {isLocked ? 'Locked' : 'Lock'}: {target.label}
              </button>
              {canResize && !isLocked && (
                <div
                  onPointerDown={(event) => start(event, target, 'size', rect)}
                  onPointerMove={move}
                  onPointerUp={end}
                  style={{
                    background: color,
                    cursor: 'ew-resize',
                    height: CORNER_SIZE,
                    position: 'absolute',
                    right: 0,
                    top: 0,
                    touchAction: 'none',
                    width: CORNER_SIZE,
                  }}
                />
              )}
            </div>
          );
        })}
    </>
  );
};
