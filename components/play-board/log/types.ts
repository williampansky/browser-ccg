import { Card } from "../../../engine";
import { LogCardTrigger } from "../log-card-trigger";

/**
 * Log markup props.
 */
export interface LogRenderProps {
  colors: Record<'0' | '1', string>;
  myName: string;
  onInspect: (card: Card) => void;
  trigger: LogCardTrigger;
}
