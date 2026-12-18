import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import type { MouseEvent } from "react";
import { usePanesStore } from "../../../stores/panes-store";
import { useTreeStore } from "../../../stores/tree-store";
import { tabKey, type PaneTab as Tab } from "../model/pane-tabs";
import { TabIcon } from "./tab-icon";

const MIDDLE_BUTTON = 1;

export function PaneTab({ tab, active }: { tab: Tab; active: boolean }) {
  const key = tabKey(tab);
  const node = useTreeStore((state) =>
    tab.kind === "page" ? state.nodes.find((item) => item.id === tab.nodeId) : undefined,
  );
  const { focusTab, closeTab } = usePanesStore.getState();
  const title = (node?.title ?? tab.title) || "Untitled";

  function onMouseDown(event: MouseEvent) {
    if (event.button === MIDDLE_BUTTON) event.preventDefault();
  }

  function onAuxClick(event: MouseEvent) {
    if (event.button === MIDDLE_BUTTON) closeTab(key);
  }

  return (
    <div
      className={`sv-tab${active ? " sv-tab-active" : ""}`}
      role="tab"
      aria-selected={active}
      title={title}
      onClick={() => focusTab(key)}
      onMouseDown={onMouseDown}
      onAuxClick={onAuxClick}
    >
      <span className="sv-tab-icon">
        <TabIcon tab={tab} emoji={node?.icon ?? ""} />
      </span>
      <span className="sv-tab-title">{title}</span>
      <button
        className="sv-tab-close"
        aria-label={`Close ${title}`}
        onClick={(event) => {
          event.stopPropagation();
          closeTab(key);
        }}
      >
        <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} />
      </button>
    </div>
  );
}
