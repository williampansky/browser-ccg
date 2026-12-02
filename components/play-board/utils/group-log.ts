import { LogLine } from '../log-line';

/**
 * Groups log lines into blocks: a turn header and an info line stand alone,
 * and an action takes the result lines under it (a result with no action
 * above it gets a block of its own).
 */
export const groupLog = (lines: LogLine[]): LogLine[][] => {
  const blocks: LogLine[][] = [];

  for (const line of lines) {
    const last = blocks[blocks.length - 1];
    const isOpen = last && last[0].kind === 'action' && line.kind === 'effect';
    if (isOpen) last.push(line);
    else blocks.push([line]);
  }

  return blocks;
};
