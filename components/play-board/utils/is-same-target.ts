import { TargetRef } from "../../../engine";

/**
 * Determines if two target references refer to the same target. This is used to
 * determine if a target is the same as another target, which is important for
 * determining if an action can be performed on a target or not.
 *
 * @param a The first target reference to compare.
 * @param b The second target reference to compare.
 * @returns True if the two target refs refer to the same target
 */
export const isSameTarget = (a: TargetRef, b: TargetRef) => {
  return a.kind === 'hero'
    ? b.kind === 'hero' && a.player === b.player
    : b.kind === 'minion' && a.instanceId === b.instanceId;
};
