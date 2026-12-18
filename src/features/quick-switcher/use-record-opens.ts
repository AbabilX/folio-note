import { useEffect } from "react";
import { usePanesStore } from "../../stores/panes-store";
import { useTreeStore } from "../../stores/tree-store";
import { nodeIdForTabKey } from "./model/tab-node";
import { useRecentStore } from "./recent-store";

function record(nodeId: number | null) {
  const { spaceId } = useTreeStore.getState();
  if (spaceId !== null && nodeId !== null) useRecentStore.getState().record(spaceId, nodeId);
}

export function useRecordOpens() {
  useEffect(() => {
    const stopTree = useTreeStore.subscribe((state, before) => {
      if (state.selectedId !== before.selectedId) record(state.selectedId);
    });
    const stopPanes = usePanesStore.subscribe((state, before) => {
      if (state.activeKey && state.activeKey !== before.activeKey) {
        record(nodeIdForTabKey(useTreeStore.getState().nodes, state.activeKey));
      }
    });
    return () => {
      stopTree();
      stopPanes();
    };
  }, []);
}
