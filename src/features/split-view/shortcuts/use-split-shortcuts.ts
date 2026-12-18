import { useShortcut } from "../../../lib/shortcuts/use-shortcut";
import { usePanesStore } from "../../../stores/panes-store";

export function useSplitShortcuts() {
  useShortcut("toggle-side-pane", () => usePanesStore.getState().toggleSide());

  useShortcut("close-side-tab", () => {
    const panes = usePanesStore.getState();
    if (!panes.sideOpen || panes.focused !== "side" || !panes.activeKey) return false;
    panes.closeTab(panes.activeKey);
  });
}
