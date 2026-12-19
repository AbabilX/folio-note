import { Fragment } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import type { SideRow } from "./side-rows";
import type { EditAnchor } from "./use-picker-state";

interface SidePopoverProps {
  anchor: EditAnchor;
  rows: SideRow[];
  activeIndex: number;
  hover: (index: number) => void;
  onPointerEnter: () => void;
  apply: (index: number) => void;
}

export function SidePopover({ anchor, rows, activeIndex, hover, onPointerEnter, apply }: SidePopoverProps) {
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { preferred: "left", maxHeightLimit: 360 });

  if (rows.length === 0) return null;

  return (
    <div
      className="mp-popover mp-side"
      role="menu"
      data-model-picker
      ref={popupRef}
      style={hiddenStyle}
      onPointerEnter={onPointerEnter}
    >
      {rows.map((row, index) => {
        if (row.kind === "header") {
          return (
            <Fragment key={row.key}>
              {index > 0 && <hr className="mp-divider" aria-hidden="true" />}
              <div className="mp-header">{row.name}</div>
            </Fragment>
          );
        }
        return (
          <button
            key={row.key}
            type="button"
            role="menuitemradio"
            aria-checked={row.selected}
            className={`mp-row${index === activeIndex ? " mp-row-on" : ""}${row.selected ? " mp-row-selected" : ""}`}
            onPointerMove={() => hover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => apply(index)}
          >
            <span className="mp-row-copy">
              <span className="mp-row-label">{row.name}</span>
            </span>
            <span className="mp-row-end" aria-hidden="true">
              {row.selected && <HugeiconsIcon className="mp-tick" icon={Tick02Icon} size={14} strokeWidth={2.1} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
