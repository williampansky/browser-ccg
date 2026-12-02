import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { PHONE_PARAM, PORTRAIT_DEVICE } from '../play-board/use-is-phone';

type ScreenSize = {
  height: number;
  id: string;
  isPhone: boolean;
  /** A phone held upright: its own layout overlay (`PLAY_LAYOUT_PORTRAIT`). */
  isPortrait?: boolean;
  label: string;
  width: number;
};

/** The window sizes the lab can pretend to be (`?size=<id>`). */
export const SCREEN_SIZES: ScreenSize[] = [
  {
    id: 'phone-s',
    label: 'Small phone',
    width: 740,
    height: 360,
    isPhone: true,
  },
  { id: 'phone', label: 'Phone', width: 844, height: 390, isPhone: true },
  {
    id: 'phone-l',
    label: 'Large phone',
    width: 932,
    height: 430,
    isPhone: true,
  },
  {
    id: 'phone-p',
    label: 'Portrait phone',
    width: 390,
    height: 844,
    isPhone: true,
    isPortrait: true,
  },
  {
    id: 'phone-ps',
    label: 'Small portrait',
    width: 360,
    height: 740,
    isPhone: true,
    isPortrait: true,
  },
  { id: 'tablet', label: 'Tablet', width: 1024, height: 768, isPhone: false },
  { id: 'laptop', label: 'Laptop', width: 1440, height: 900, isPhone: false },
];

/** Marks the lab page that sits inside the frame, so it hides the size bar. */
export const FRAMED_PARAM = 'framed';
export const SIZE_PARAM = 'size';
/** Where the framed lab puts its panel: the black space beside the frame. */
export const PANEL_SLOT_ID = 'lab-panel-slot';
const SYNC_MS = 700;

const barStyle: CSSProperties = {
  background: '#10131c',
  border: '1px solid #3a4260',
  borderRadius: 6,
  color: '#cdd3e4',
  fontSize: 12,
  padding: '4px 6px',
  zIndex: 100000,
};

/** The size bar: "Full window" plus one button per size. */
export const SizeBar = ({
  current,
  onPick,
  style,
}: {
  current: string | null;
  onPick: (id: string | null) => void;
  style?: CSSProperties;
}): ReactElement => (
  <div style={{ ...barStyle, ...style }}>
    Window:{' '}
    <button
      aria-pressed={current === null}
      onClick={() => onPick(null)}
      style={{ fontWeight: current === null ? 700 : 400, marginRight: 4 }}
    >
      Full
    </button>
    {SCREEN_SIZES.map((size) => (
      <button
        key={size.id}
        aria-pressed={current === size.id}
        onClick={() => onPick(size.id)}
        style={{ fontWeight: current === size.id ? 700 : 400, marginRight: 4 }}
        title={`${size.width} x ${size.height}`}
      >
        {size.label}
      </button>
    ))}
  </div>
);

/** The lab's own URL with the size switch changed, as a path and query. */
export const urlForSize = (search: string, id: string | null): string => {
  const params = new URLSearchParams(search);
  params.delete(FRAMED_PARAM);
  if (id) params.set(SIZE_PARAM, id);
  else params.delete(SIZE_PARAM);
  const text = params.toString();

  return `${window.location.pathname}${text ? `?${text}` : ''}`;
};

/**
 * The whole lab (panel, drag handles and all) running in a frame of a chosen
 * window size, unscaled so dragging stays one pixel to one pixel and the
 * media queries behave as on that screen. The lab inside keeps its own URL
 * up to date; this copies it to the address bar (with the size switch) so the
 * URL can still be baked with `npm run board`.
 */
export const SizeFrame = ({
  sizeId,
}: {
  sizeId: string;
}): ReactElement | null => {
  const size = SCREEN_SIZES.find((entry) => entry.id === sizeId);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  const buildSrc = (
    search: string,
    isPhone: boolean,
    isPortrait: boolean,
  ): string => {
    const params = new URLSearchParams(search);
    params.delete(SIZE_PARAM);
    params.set(FRAMED_PARAM, '1');
    if (isPhone)
      params.set(PHONE_PARAM, isPortrait ? PORTRAIT_DEVICE : 'phone');
    else params.delete(PHONE_PARAM);

    return `${window.location.pathname}?${params.toString()}`;
  };

  // A phone size needs `device=phone` (a reload); other sizes resize live.
  const isPhone = size?.isPhone ?? false;
  const isPortrait = size?.isPortrait ?? false;
  useEffect(() => {
    const live = frameRef.current?.contentWindow?.location.search;
    setSrc(buildSrc(live ?? window.location.search, isPhone, isPortrait));
  }, [isPhone, isPortrait]);

  useEffect(() => {
    const timer = setInterval(() => {
      const search = frameRef.current?.contentWindow?.location.search;
      if (search === undefined) return;
      const params = new URLSearchParams(search);
      params.delete(FRAMED_PARAM);
      params.delete(PHONE_PARAM);
      params.set(SIZE_PARAM, sizeId);
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}?${params.toString()}`,
      );
    }, SYNC_MS);

    return () => clearInterval(timer);
  }, [sizeId]);

  if (!size || !src) return null;

  return (
    <div style={{ background: '#05060a', minHeight: '100vh', padding: 8 }}>
      <SizeBar
        current={sizeId}
        onPick={(id) => {
          window.location.href = urlForSize(
            frameRef.current?.contentWindow?.location.search ?? '',
            id,
          );
        }}
        style={{ display: 'inline-block', marginBottom: 8 }}
      />{' '}
      <small style={{ color: '#9aa3b8' }}>
        {size.width} x {size.height}, shown at full size; the lab panel is
        beside it (below it when the window is too narrow)
      </small>
      <div
        style={{
          alignItems: 'flex-start',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <iframe
          ref={frameRef}
          src={src}
          title="Board lab at a chosen window size"
          style={{
            background: '#000',
            border: '1px solid #3a4260',
            display: 'block',
            flex: 'none',
            height: size.height,
            width: size.width,
          }}
        />
        <div id={PANEL_SLOT_ID} style={{ flex: '0 0 320px' }} />
      </div>
    </div>
  );
};
