import { PLAY_LAYOUT } from '../play-board/layout-css';

/** The saved knobs (what /play uses), which the lab starts from. */
export const labLayout = (): Record<string, string> => ({ ...PLAY_LAYOUT });
