import { usePanesStore } from "../../../stores/panes-store";
import { useTreeStore } from "../../../stores/tree-store";
import { activeTab } from "../model/pane-tabs";
import type { PaneName } from "../model/drop-plan";

function showActiveMainPage() {
  const shown = activeTab(usePanesStore.getState().mainTabs);
  const pageId = shown?.kind === "page" ? shown.nodeId : null;
  if (useTreeStore.getState().selectedId !== pageId) useTreeStore.getState().select(pageId);
}

export function activateMainTab(key: string) {
  usePanesStore.getState().activateMainTab(key);
  showActiveMainPage();
}

export function closeMainTab(key: string) {
  usePanesStore.getState().closeMainTab(key);
  showActiveMainPage();
}

export function placeTab(from: PaneName, to: PaneName, key: string, index: number) {
  const panes = usePanesStore.getState();
  if (from === to) return panes.reorderTab(to, key, index);
  panes.moveTabToOtherPane(from, key, index);
  showActiveMainPage();
}
