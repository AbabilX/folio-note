import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, LayoutTwoColumnIcon, Target01Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { usePopupPosition } from "../../lib/popup-position/use-popup-position";
import type { MapNode } from "../../lib/types";
import type { FocusDepth } from "../../stores/file-map-store";

interface MapNodeMenuProps {
  node: MapNode;
  at: { x: number; y: number };
  isFocused: boolean;
  onOpen: (beside: boolean) => void;
  onFocus: (depth: FocusDepth) => void;
  onClearFocus: () => void;
  onClose: () => void;
}

export function MapNodeMenu({ node, at, isFocused, onOpen, onFocus, onClearFocus, onClose }: MapNodeMenuProps) {
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>({ x: at.x, y: at.y }, { preferred: "below" });

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [onClose, popupRef]);

  const openLabel = node.kind === "folder" ? "Reveal in sidebar" : node.kind === "file" ? "Preview file" : "Open note";

  return (
    <div ref={popupRef} className="fm-node-menu" style={hiddenStyle} role="menu" aria-label={node.title || "Untitled"}>
      <div className="fm-node-menu-head">{node.title || "Untitled"}</div>
      <button
        className="fm-node-menu-item"
        role="menuitem"
        onClick={() => {
          onClose();
          onOpen(false);
        }}
      >
        <HugeiconsIcon icon={ViewIcon} size={14} strokeWidth={1.6} />
        <span>{openLabel}</span>
      </button>
      {node.kind === "page" && (
        <button
          className="fm-node-menu-item"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpen(true);
          }}
        >
          <HugeiconsIcon icon={LayoutTwoColumnIcon} size={14} strokeWidth={1.6} />
          <span>Open beside</span>
        </button>
      )}
      <div className="fm-node-menu-sep" />
      <button
        className="fm-node-menu-item"
        role="menuitem"
        onClick={() => {
          onClose();
          onFocus(1);
        }}
      >
        <HugeiconsIcon icon={Target01Icon} size={14} strokeWidth={1.6} />
        <span>Focus cluster (1 hop)</span>
      </button>
      <button
        className="fm-node-menu-item"
        role="menuitem"
        onClick={() => {
          onClose();
          onFocus(2);
        }}
      >
        <HugeiconsIcon icon={Target01Icon} size={14} strokeWidth={1.6} />
        <span>Focus wider (2 hops)</span>
      </button>
      {isFocused && (
        <button
          className="fm-node-menu-item"
          role="menuitem"
          onClick={() => {
            onClose();
            onClearFocus();
          }}
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.6} />
          <span>Show full map</span>
        </button>
      )}
    </div>
  );
}
