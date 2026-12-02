/**
 * Renders log markup: `**Player 1**` (coloured by side) and `__Card__` (bold
 * italic).
 */
export const plain = (text?: string): string => {
  return (text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};
