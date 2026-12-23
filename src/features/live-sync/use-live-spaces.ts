import { useEffect, useRef } from "react";
import { useSpacesStore } from "../../stores/spaces-store";
import { useLiveSyncStore } from "./live-sync-store";

export function useLiveSpaces() {
  const tick = useLiveSyncStore((state) => state.tick);
  const lastTick = useRef(tick);

  useEffect(() => {
    if (tick === lastTick.current) return;
    lastTick.current = tick;
    useSpacesStore.getState().refreshLive().catch(() => undefined);
  }, [tick]);
}
