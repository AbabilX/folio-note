import { useEffect } from "react";
import { usePanesStore } from "../../../stores/panes-store";
import { splitShortcut } from "./split-shortcut";

export function useSplitShortcuts() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const action = splitShortcut(event);
      if (!action) return;
      const panes = usePanesStore.getState();
      if (action === "toggle-side") {
        event.preventDefault();
        event.stopPropagation();
        panes.toggleSide();
        return;
      }
      if (!panes.sideOpen || panes.focused !== "side" || !panes.activeKey) return;
      event.preventDefault();
      event.stopPropagation();
      panes.closeTab(panes.activeKey);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
}
