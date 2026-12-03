import { Card } from "../../../engine";

/**
 * A card only if its Airtable row is active; an inactive one is treated as
 * missing (the choose dialog then shows a blank card).
 */
export const activeCard = (c?: Card): Card | undefined => {
  return c?.active ? c : undefined;
};
