import type { DragEvent } from "react";
import type { PaneName } from "../model/drop-plan";

const TAB_TYPE = "application/x-cairn-pane-tab";

export interface DraggedTab {
  pane: PaneName;
  key: string;
}

let current: DraggedTab | null = null;

export function startTabDrag(event: DragEvent, tab: DraggedTab) {
  current = tab;
  event.dataTransfer.setData(TAB_TYPE, tab.key);
  event.dataTransfer.effectAllowed = "move";
}

export function endTabDrag() {
  current = null;
}

export function draggedTabOf(event: DragEvent): DraggedTab | null {
  return event.dataTransfer.types.includes(TAB_TYPE) ? current : null;
}
