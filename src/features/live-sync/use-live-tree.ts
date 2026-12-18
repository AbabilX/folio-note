import { useEffect, useRef } from "react";
import { notes } from "../../lib/api-notes";
import { useTreeStore } from "../../stores/tree-store";
import { useLiveSyncStore } from "./live-sync-store";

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
        useTreeStore.setState({ nodes });
      })
      .catch(() => undefined);
  }, [tick]);
}
