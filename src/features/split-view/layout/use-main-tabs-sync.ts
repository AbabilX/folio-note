import { useEffect } from "react";
import { usePanesStore } from "../../../stores/panes-store";
import { useTreeStore } from "../../../stores/tree-store";
import { tabForNode } from "../drop-overlay/dragged-tab";

export function useMainTabsSync() {
  const spaceId = useTreeStore((state) => state.spaceId);
  const selectedId = useTreeStore((state) => state.selectedId);

  useEffect(() => {
    usePanesStore.getState().resetMainTabs();
  }, [spaceId]);

  useEffect(() => {
    if (selectedId === null) return;
    const panes = usePanesStore.getState();
    panes.closeSidePage(selectedId);
    const tab = tabForNode(useTreeStore.getState().nodes.find((node) => node.id === selectedId));
    if (tab?.kind === "page") panes.showMainPage(tab);
  }, [selectedId]);
}
