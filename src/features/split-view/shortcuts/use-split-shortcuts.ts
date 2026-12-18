import { useShortcut } from "../../../lib/shortcuts/use-shortcut";
import { usePanesStore } from "../../../stores/panes-store";
import { closeMainTab } from "../tabs/main-tab-actions";

export function useSplitShortcuts() {
  useShortcut("toggle-side-pane", () => usePanesStore.getState().toggleSide());

  useShortcut("close-side-tab", () => {
    const panes = usePanesStore.getState();
    if (!panes.sideOpen) return false;
    const key = panes.focused === "side" ? panes.activeKey : panes.mainTabs.activeKey;
    if (!key) return false;
    if (panes.focused === "side") panes.closeTab(key);
    else closeMainTab(key);
  });
}
