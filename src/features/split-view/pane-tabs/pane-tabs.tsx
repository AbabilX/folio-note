import { HugeiconsIcon } from "@hugeicons/react";
import { LayoutTwoColumnIcon, Maximize01Icon } from "@hugeicons/core-free-icons";
import { loadAttachment } from "../../../lib/attachment-cache";
import { usePanesStore } from "../../../stores/panes-store";
import { useToastStore } from "../../../stores/toast-store";
import { useViewerStore } from "../../../stores/viewer-store";
import { activeTab, tabKey } from "../model/pane-tabs";
import { PaneTab } from "./pane-tab";
import "./pane-tabs.css";

function expandFile(attachmentId: string) {
  loadAttachment(attachmentId)
    .then((attachment) => useViewerStore.getState().expand(attachment))
    .catch((error) => useToastStore.getState().show(String(error)));
}

export function PaneTabs() {
  const tabs = usePanesStore((state) => state.tabs);
  const activeKey = usePanesStore((state) => state.activeKey);
  const toggleSide = usePanesStore((state) => state.toggleSide);
  const current = activeTab({ tabs, activeKey });

  return (
    <header className="sv-tabs">
      <div className="sv-tabs-list" role="tablist" aria-label="Side pane tabs">
        {tabs.map((tab) => (
          <PaneTab key={tabKey(tab)} tab={tab} active={tabKey(tab) === activeKey} />
        ))}
      </div>
      {current?.kind === "file" && (
        <button className="sv-tabs-action" title="Open full window" onClick={() => expandFile(current.attachmentId)}>
          <HugeiconsIcon icon={Maximize01Icon} size={14} strokeWidth={1.7} />
        </button>
      )}
      <button className="sv-tabs-action" title="Hide side pane (⌘\)" onClick={toggleSide}>
        <HugeiconsIcon icon={LayoutTwoColumnIcon} size={15} strokeWidth={1.6} />
      </button>
    </header>
  );
}
