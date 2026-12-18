import { AGENT_CARD_PADDING } from "../resize/panel-limits";

export function rightSlotWidth(reserved: boolean, cardWidth: number) {
  return reserved ? cardWidth + AGENT_CARD_PADDING : 0;
}
