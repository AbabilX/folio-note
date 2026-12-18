import { useEffect } from "react";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useLayoutStore } from "../../../stores/layout-store";
import { usePanesStore } from "../../../stores/panes-store";
import { useTreeStore } from "../../../stores/tree-store";
import { activeTab } from "../../split-view/model/pane-tabs";
import { computeAutoMentions, manualPageIds, sameIds, visiblePageIds } from "../model/auto-mentions";

export function useAutoMentions() {
  const panelOpen = useLayoutStore((state) => state.rightOpen);
  const mainId = useTreeStore((state) => state.selectedId);
  const nodes = useTreeStore((state) => state.nodes);
  const sideOpen = usePanesStore((state) => state.sideOpen);
  const tabs = usePanesStore((state) => state.tabs);
  const activeKey = usePanesStore((state) => state.activeKey);
  const manualPages = useAgentContextStore((state) => state.pages);
  const dismissedIds = useAgentContextStore((state) => state.dismissedAutoIds);

  useEffect(() => {
    const store = useAgentContextStore.getState();
    if (!panelOpen) {
      if (store.autoIds.length > 0 || store.dismissedAutoIds.length > 0) store.resetAuto();
      return;
    }
    const side = { sideOpen, tab: activeTab({ tabs, activeKey }) };
    const visibleIds = visiblePageIds(mainId, side, nodes);
    const nextIds = computeAutoMentions(visibleIds, dismissedIds, manualPageIds(manualPages));
    if (!sameIds(store.autoIds, nextIds)) store.setAutoIds(nextIds);
  }, [panelOpen, mainId, nodes, sideOpen, tabs, activeKey, manualPages, dismissedIds]);
}
