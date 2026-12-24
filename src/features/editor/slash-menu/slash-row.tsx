import { HugeiconsIcon } from "@hugeicons/react";
import type { MouseEvent } from "react";
import type { SlashItem } from "./slash-items";

interface SlashRowProps {
  item: SlashItem;
  active: boolean;
  onPoint: () => void;
  onChoose: () => void;
}

export function SlashRow({ item, active, onPoint, onChoose }: SlashRowProps) {
  function pointWhenMoved({ movementX, movementY }: MouseEvent) {
    if (!active && (movementX !== 0 || movementY !== 0)) onPoint();
  }

  return (
    <button type="button" className="slash-menu-item" role="option" aria-selected={active} data-active={active} onMouseMove={pointWhenMoved} onClick={onChoose}>
      <span className="slash-menu-icon">
        <HugeiconsIcon icon={item.icon} size={17} strokeWidth={1.6} />
      </span>
      <span className="slash-menu-text">
        <span className="slash-menu-title">{item.title}</span>
        <span className="slash-menu-hint">{item.hint}</span>
      </span>
    </button>
  );
}
