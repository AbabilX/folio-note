import { HugeiconsIcon } from "@hugeicons/react";
import { LayoutTwoColumnIcon, Maximize01Icon } from "@hugeicons/core-free-icons";
import { loadAttachment } from "../../../lib/attachment-cache";
import { usePanesStore } from "../../../stores/panes-store";
import { useToastStore } from "../../../stores/toast-store";
import { useViewerStore } from "../../../stores/viewer-store";
import { activeTab } from "../model/pane-tabs";
import { PaneTabs } from "./pane-tabs";

function expandFile(attachmentId: string) {
  loadAttachment(attachmentId)
    .then((attachment) => useViewerStore.getState().expand(attachment))
    .catch((error) => useToastStore.getState().show(String(error)));
}

export function SideTabs() {
  const tabs = usePanesStore((state) => state.tabs);
  const activeKey = usePanesStore((state) => state.activeKey);
  const { toggleSide, focusTab, closeTab } = usePanesStore.getState();
  const current = activeTab({ tabs, activeKey });

  return (
    <PaneTabs pane="side" list={{ tabs, activeKey }} label="Side pane tabs" onActivate={focusTab} onClose={closeTab}>
      {current?.kind === "file" && (
        <button className="sv-tabs-action" title="Open full window" onClick={() => expandFile(current.attachmentId)}>
          <HugeiconsIcon icon={Maximize01Icon} size={14} strokeWidth={1.7} />
        </button>
      )}
      <button className="sv-tabs-action" title="Hide side pane (⌘\)" onClick={toggleSide}>
        <HugeiconsIcon icon={LayoutTwoColumnIcon} size={15} strokeWidth={1.6} />
      </button>
    </PaneTabs>
  );
}
