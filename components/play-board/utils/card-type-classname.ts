import styles from '../play-board.module.scss';

/**
 * Card type -> accent colour class (minion blue, spell purple, weapon orange,
 * item teal).
 */
export const cardTypeClassName = (type?: string) => {
  return type ? (styles[`type_${type}`] ?? '') : '';
};
