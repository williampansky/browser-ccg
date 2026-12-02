/**
 * While a drag is active the body carries this class, which hides the hover
 * popups (see play-board.module.scss). This only handles the body class,
 * it does not handle the drag events themselves.
 */
export const setBodyDraggingClass = (on: boolean) => {
  return document.body.classList.toggle('dragging', on);
};
