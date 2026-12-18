import { HugeiconsIcon } from "@hugeicons/react";
import { LayoutTwoColumnIcon } from "@hugeicons/core-free-icons";
import { usePanesStore } from "../../../stores/panes-store";
import { PaneTabs } from "./pane-tabs";

export function SideTabs() {
  const tabs = usePanesStore((state) => state.tabs);
  const activeKey = usePanesStore((state) => state.activeKey);
  const { toggleSide, focusTab, closeTab } = usePanesStore.getState();

  return (
    <PaneTabs pane="side" list={{ tabs, activeKey }} label="Side pane tabs" onActivate={focusTab} onClose={closeTab}>
      <button className="sv-tabs-action" title="Hide side pane (⌘\)" onClick={toggleSide}>
        <HugeiconsIcon icon={LayoutTwoColumnIcon} size={15} strokeWidth={1.6} />
      </button>
    </PaneTabs>
  );
}
