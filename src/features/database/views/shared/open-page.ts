import { IS_MAC } from "../../../../lib/shortcuts/platform";
import type { DatabaseRow } from "../../../../lib/types";
import { openNode } from "../../../quick-switcher/open-node";

type ModClick = Pick<MouseEvent, "metaKey" | "ctrlKey">;

export function opensBeside(event: ModClick, isMac: boolean): boolean {
  return !(isMac ? event.metaKey : event.ctrlKey);
}

export function openPage(row: DatabaseRow, event: ModClick) {
  openNode(row.node, opensBeside(event, IS_MAC));
}
