/**
 * A deck's own name for the deck panel's heading; undefined for an unnamed deck
 * (the generated "a random deck" names read as sentence text, not a title).
 */
export const namedDeck = (name?: string) => {
  return name && !/^an? random /i.test(name) && name !== 'Unnamed'
    ? name
    : undefined;
};
