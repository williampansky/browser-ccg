import { PLAY_LAYOUT, PLAY_LAYOUT_PHONE } from '../play-board/layout-css';
import { PHONE_PARAM } from '../play-board/use-is-phone';

/**
 * The saved knobs (what /play uses), which the lab starts from: the phone
 * overlay too when the lab runs as a phone (`device=phone`, set by the size
 * frame), as /play does.
 */
export const labLayout = (): Record<string, string> => {
  const isPhone =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get(PHONE_PARAM) === 'phone';

  return { ...PLAY_LAYOUT, ...(isPhone ? PLAY_LAYOUT_PHONE : {}) };
};
