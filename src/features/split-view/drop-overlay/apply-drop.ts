import { usePanesStore } from "../../../stores/panes-store";
import { useTreeStore } from "../../../stores/tree-store";
import type { DropAction } from "../model/drop-plan";

export function mainPageId(): number | null {
  const { nodes, selectedId } = useTreeStore.getState();
  return nodes.some((node) => node.id === selectedId && node.kind === "page") ? selectedId : null;
}

export function applyDrop(action: DropAction) {
  const panes = usePanesStore.getState();
  if (action.type === "open-side") panes.openSide(action.tab, action.place);
  if (action.type === "open-main") {
    useTreeStore.getState().select(action.nodeId);
    panes.setFocused("main");
  }
}
