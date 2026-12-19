import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, ChartNetworkIcon, Target01Icon } from "@hugeicons/core-free-icons";
import { PanelToggles, SidebarToggleWhenHidden } from "../../app/topbar";
import type { MapNode } from "../../lib/types";
import type { FocusDepth } from "../../stores/file-map-store";

interface TopChromeProps {
  split: boolean;
  scopeLabel: string;
  onClose: () => void;
}

export function MapTopChrome({ split, scopeLabel, onClose }: TopChromeProps) {
  if (split) {
    return (
      <div className="fm-top-float fm-top-float-split">
        <div className="fm-glass-btn-group">
          <button className="fm-dock-btn" title="Close file map (Esc)" aria-label="Close file map" onClick={onClose}>
            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.7} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fm-top-float" data-tauri-drag-region>
      <div className="fm-top-left">
        <SidebarToggleWhenHidden />
        <span className="fm-scope-chip">
          <HugeiconsIcon icon={ChartNetworkIcon} size={14} strokeWidth={1.6} />
          <span>{scopeLabel}</span>
        </span>
      </div>
      <div className="fm-top-spacer" data-tauri-drag-region />
      <div className="fm-top-right">
        <button className="topbar-button" title="Close file map (Esc)" aria-label="Close file map" onClick={onClose}>
          <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.6} />
        </button>
        <PanelToggles />
      </div>
    </div>
  );
}

interface FocusBannerProps {
  node: MapNode;
  depth: FocusDepth;
  onChangeDepth: (depth: FocusDepth) => void;
  onClear: () => void;
}

export function MapFocusBanner({ node, depth, onChangeDepth, onClear }: FocusBannerProps) {
  return (
    <div className="fm-focus-banner" role="status">
      <HugeiconsIcon icon={Target01Icon} size={14} strokeWidth={1.7} />
      <span className="fm-focus-title">{node.title || "Untitled"}</span>
      <div className="fm-seg fm-seg-compact">
        <button className={`fm-seg-btn${depth === 1 ? " fm-seg-on" : ""}`} onClick={() => onChangeDepth(1)}>
          1 hop
        </button>
        <button className={`fm-seg-btn${depth === 2 ? " fm-seg-on" : ""}`} onClick={() => onChangeDepth(2)}>
          2 hops
        </button>
      </div>
      <button className="fm-tiny-btn" title="Show full map" aria-label="Exit local focus" onClick={onClear}>
        <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={1.8} />
      </button>
    </div>
  );
}

interface HoverChipProps {
  node: MapNode;
  degree: number;
  spaceName?: string;
}

export function MapHoverChip({ node, degree, spaceName }: HoverChipProps) {
  const kindLabel = node.kind === "folder" ? "Folder" : node.kind === "file" ? "File" : "Page";
  return (
    <div className="fm-hover-chip" aria-hidden="true">
      <div className="fm-hover-title">{node.title || "Untitled"}</div>
      <div className="fm-hover-meta">
        <span>{kindLabel}</span>
        {spaceName && <span>· {spaceName}</span>}
        <span>
          · {degree} {degree === 1 ? "connection" : "connections"}
        </span>
      </div>
    </div>
  );
}
