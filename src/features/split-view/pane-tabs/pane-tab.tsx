import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import type { DragEvent, MouseEvent } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import type { PaneTab as Tab } from "../model/pane-tabs";
import { TabIcon } from "./tab-icon";

const MIDDLE_BUTTON = 1;

interface PaneTabProps {
  tab: Tab;
  active: boolean;
  dropTarget: boolean;
  onActivate: () => void;
  onClose: () => void;
  onDragStart: (event: DragEvent) => void;
  onDragEnd: () => void;
  onDragOver: (event: DragEvent) => void;
  onDrop: (event: DragEvent) => void;
}

function tabClass(active: boolean, dropTarget: boolean) {
  return `sv-tab${active ? " sv-tab-active" : ""}${dropTarget ? " sv-tab-drop-target" : ""}`;
}

export function PaneTab({ tab, active, dropTarget, onActivate, onClose, ...dragProps }: PaneTabProps) {
  const node = useTreeStore((state) =>
    tab.kind === "page" ? state.nodes.find((item) => item.id === tab.nodeId) : undefined,
  );
  const title = (node?.title ?? tab.title) || "Untitled";

  function onMouseDown(event: MouseEvent) {
    if (event.button === MIDDLE_BUTTON) event.preventDefault();
  }

  function onAuxClick(event: MouseEvent) {
    if (event.button === MIDDLE_BUTTON) onClose();
  }

  return (
    <div
      className={tabClass(active, dropTarget)}
      role="tab"
      aria-selected={active}
      title={title}
      draggable
      onClick={onActivate}
      onMouseDown={onMouseDown}
      onAuxClick={onAuxClick}
      {...dragProps}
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
          onClose();
        }}
      >
        <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} />
      </button>
    </div>
  );
}
