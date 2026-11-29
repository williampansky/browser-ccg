import { StatusBadge } from '../play-board/minion-model';

export interface MinionConfig {
  guardVariant: 'svg' | 'png';
  glyphs: Record<StatusBadge['kind'], string>;
  /** How long the shake itself runs (`minionShake` in board-minion.module.scss) */
  shakeMs: number;
}

export const minionConfig: MinionConfig = {
  guardVariant: 'png',
  glyphs: {
    rush: '⚡',
    onslaught: 'x2',
    disabled: '🕸️',
    expiring: '⌛',
    asleep: '💤',
    noAttack: '🚫',
    silenced: '⛔',
    onDeath: '☠️',
  },
  shakeMs: 500,
};
