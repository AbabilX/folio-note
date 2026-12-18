import type { ReactNode } from "react";
import "./split-header.css";

interface SplitHeaderProps {
  leading?: ReactNode;
  trailing?: ReactNode;
  slotRef: (element: HTMLDivElement | null) => void;
}

export function SplitHeader({ leading, trailing, slotRef }: SplitHeaderProps) {
  return (
    <div className={`ph sv-header${trailing ? " ph-window" : ""}`} data-tauri-drag-region>
      {leading}
      <div className="sv-header-slot" ref={slotRef} data-tauri-drag-region />
      {trailing}
    </div>
  );
}
