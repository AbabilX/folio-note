import { usePanesStore } from "../../../stores/panes-store";
import { useTreeStore } from "../../../stores/tree-store";
import { planDrop, type PaneName } from "../model/drop-plan";
import type { PaneTab } from "../model/pane-tabs";

export function mainPageId(): number | null {
  const { nodes, selectedId } = useTreeStore.getState();
  return nodes.some((node) => node.id === selectedId && node.kind === "page") ? selectedId : null;
}

export function applyDrop(zone: PaneName, tab: PaneTab) {
  const panes = usePanesStore.getState();
  const plan = planDrop(zone, tab, mainPageId(), panes);
  if (plan.type === "focus-main") panes.setFocused("main");
  if (plan.type === "focus-side") panes.focusTab(plan.key);
  if (plan.type === "open-side") panes.openSide(plan.tab);
  if (plan.type === "open-main") {
    useTreeStore.getState().select(plan.nodeId);
    panes.setFocused("main");
  }
}
