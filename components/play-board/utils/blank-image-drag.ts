/**
 * An invisible 1px drag image: the aim arrow shows an attack, so no ghost of
 * the attacker needs to cover the targets.
 */
export const blankDragImage = (() => {
  if (typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = `data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7`;

  return img;
})();
