import { useEffect } from "react";
import { zoomKeyAction, type ZoomAction } from "./zoom-keys";

export function useZoomKeys(onZoom: (action: ZoomAction) => void, active = true) {
  useEffect(() => {
    if (!active) return;
    function handleKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const action = zoomKeyAction({ key: event.key, target: event.target as HTMLElement | null });
      if (!action) return;
      event.preventDefault();
      onZoom(action);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onZoom, active]);
}
