import { useEffect, useRef } from "react";
import { notes } from "../../lib/api-notes";
import { usePanesStore } from "../../stores/panes-store";
import { useTreeStore } from "../../stores/tree-store";
import { useLiveSyncStore } from "./live-sync-store";
import { reconcileLiveTree } from "./reconcile-tree";

export function useLiveTree() {
  const tick = useLiveSyncStore((state) => state.tick);
  const lastTick = useRef(tick);

  useEffect(() => {
    if (tick === lastTick.current) return;
    lastTick.current = tick;
    const spaceId = useTreeStore.getState().spaceId;
    if (spaceId === null) return;
    notes
      .listNodes(spaceId)
      .then((nodes) => {
        const current = useTreeStore.getState();
        if (current.spaceId !== spaceId || JSON.stringify(current.nodes) === JSON.stringify(nodes)) return;
        const reconciled = reconcileLiveTree(current.nodes, nodes, current.selectedId, current.openFolders);
        if (reconciled.removedSelected && current.selectedId !== null) {
          usePanesStore.getState().closePage(current.selectedId);
        }
        useTreeStore.setState({
          nodes,
          selectedId: reconciled.selectedId,
          openFolders: reconciled.openFolders,
        });
      })
      .catch(() => undefined);
  }, [tick]);
}
