import { TargetRef } from "../../../engine";

/**
 * A key for a target, used to identify the target in the DOM. This is used to
 * determine if a target is the same as another target, and to find the target's
 * DOM node.
 *
 * @param t The target reference to get the key for.
 * @returns A string key that uniquely identifies the target.
 */
export const targetKey = (t: TargetRef) => {
  return t.kind === 'hero' ? `h${t.player}` : `m${t.instanceId}`;
};
