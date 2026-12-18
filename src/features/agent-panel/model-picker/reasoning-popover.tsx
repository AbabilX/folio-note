import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { EFFORTS } from "../model/agents";
import type { EditAnchor } from "./use-picker-state";

interface ReasoningPopoverProps {
  anchor: EditAnchor;
  effort: string;
  allowWrites: boolean;
  activeIndex: number;
  hover: (index: number) => void;
  apply: (index: number) => void;
}

export function ReasoningPopover({ anchor, effort, allowWrites, activeIndex, hover, apply }: ReasoningPopoverProps) {
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { preferred: "left" });

  return (
    <div className="mp-popover mp-side" data-model-picker ref={popupRef} style={hiddenStyle}>
      <div className="mp-header">Reasoning</div>
      {EFFORTS.map((item, index) => (
        <div
          key={item.id}
          className={`mp-row${index === activeIndex ? " mp-row-on" : ""}`}
          onMouseMove={() => hover(index)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => apply(index)}
        >
          <span className="mp-row-name">{item.name}</span>
          {item.id === effort && <HugeiconsIcon className="mp-tick" icon={Tick02Icon} size={14} strokeWidth={2} />}
        </div>
      ))}
      <div className="mp-divider" />
      <div
        className={`mp-row${activeIndex === EFFORTS.length ? " mp-row-on" : ""}`}
        onMouseMove={() => hover(EFFORTS.length)}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => apply(EFFORTS.length)}
      >
        <span className="mp-row-name">Let the agent change my notes</span>
        <button role="switch" aria-checked={allowWrites} tabIndex={-1} className="mp-switch" />
      </div>
    </div>
  );
}
