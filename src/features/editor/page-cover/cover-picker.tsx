import { useEffect, useRef, type KeyboardEvent } from "react";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { MenuFrame } from "../../page-menu/menu/menu-frame";
import { CoverPickerPanel } from "./cover-picker-panel";
import type { GradientName } from "./model/cover";

interface CoverPickerProps {
  anchor: PopupAnchor;
  current?: GradientName;
  onGradient: (name: GradientName) => void;
  onUpload: () => void;
  onClose: (restoreFocus: boolean) => void;
}

export function CoverPicker({ anchor, current, onGradient, onUpload, onClose }: CoverPickerProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => contentRef.current?.querySelector("button")?.focus(), []);

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onClose(true);
  }

  return (
    <MenuFrame at={anchor} onClose={() => onClose(false)}>
      <div ref={contentRef} className="pm-list" onKeyDown={closeOnEscape}>
        <CoverPickerPanel
          current={current}
          onGradient={(name) => {
            onGradient(name);
            onClose(true);
          }}
          onUpload={() => {
            onUpload();
            onClose(true);
          }}
        />
      </div>
    </MenuFrame>
  );
}
