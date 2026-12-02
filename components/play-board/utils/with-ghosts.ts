import { Ghost } from '../types';
import { PlayerId } from '../../../engine';

/**
 * The row of minions with this owner's ghosts put back at the places their
 * minions died.
 */
export const withGhosts = (
  nodes: React.ReactNode[],
  ghosts: Ghost[],
  owner: PlayerId,
  renderGhost: (g: Ghost) => React.ReactNode,
) => {
  // We need to make a copy of the nodes array because
  // we will be splicing it in place.
  const out = [...nodes];

  // We need to sort the ghosts by their index so that
  // we can insert them in the correct order.
  [...ghosts]
    .filter((g) => g.owner === owner)
    .sort((a, b) => a.index - b.index)
    .forEach((g) =>
      out.splice(Math.min(g.index, out.length), 0, renderGhost(g)),
    );

  // We need to return the new array of nodes with the ghosts inserted.
  return out;
};
