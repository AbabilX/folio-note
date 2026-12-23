import { IS_MAC } from "../../../lib/shortcuts/platform";
import { blockCommandFor } from "./block-commands";
import { PICKING_CLASS } from "./block-selection-plugin";

export function duplicatesBlocks(event: KeyboardEvent, focused: Element | null = document.activeElement): boolean {
  if (blockCommandFor(event, IS_MAC) !== "duplicate") return false;
  return Boolean(focused?.closest(`.${PICKING_CLASS}, .block-menu`));
}
