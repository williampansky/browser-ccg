import {
  PLAY_LAYOUT,
  PLAY_LAYOUT_PHONE,
  PLAY_LAYOUT_PORTRAIT,
} from '../play-board/layout-css';
import { isPortraitForced, PHONE_PARAM } from '../play-board/use-is-phone';

/**
 * The saved knobs (what /play uses), which the lab starts from: the phone
 * overlay too when the lab runs as a phone (`device=phone`, set by the size
 * frame), and the portrait overlay on top for `device=phone-portrait`.
 */
export const labLayout = (): Record<string, string> => {
  const isPortrait = isPortraitForced();
  const isPhone =
    isPortrait ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get(PHONE_PARAM) === 'phone');

  return {
    ...PLAY_LAYOUT,
    ...(isPhone ? PLAY_LAYOUT_PHONE : {}),
    ...(isPortrait ? PLAY_LAYOUT_PORTRAIT : {}),
  };
};
