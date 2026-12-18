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
  apply: (index: number) => void;
}

export function SidePopover({ anchor, rows, activeIndex, hover, apply }: SidePopoverProps) {
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { preferred: "left", maxHeightLimit: 380 });

  return (
    <div className="mp-popover mp-side" data-model-picker ref={popupRef} style={hiddenStyle}>
      {rows.map((row, index) => {
        if (row.kind === "header") {
          return (
            <Fragment key={row.key}>
              {index > 0 && <div className="mp-divider" />}
              <div className="mp-header">{row.name}</div>
            </Fragment>
          );
        }
        if (row.kind === "writes") {
          return (
            <Fragment key={row.key}>
              {index > 0 && <div className="mp-divider" />}
              <div
                className={`mp-row${index === activeIndex ? " mp-row-on" : ""}`}
                onMouseMove={() => hover(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => apply(index)}
              >
                <span className="mp-row-name">Let the agent change my notes</span>
                <button
                  type="button"
                  role="switch"
                  aria-label="Let the agent change my notes"
                  aria-checked={row.on}
                  tabIndex={-1}
                  className="mp-switch"
                />
              </div>
            </Fragment>
          );
        }
        return (
          <div
            key={row.key}
            className={`mp-row${index === activeIndex ? " mp-row-on" : ""}`}
            onMouseMove={() => hover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => apply(index)}
          >
            <span className="mp-row-name">{row.name}</span>
            {row.selected && <HugeiconsIcon className="mp-tick" icon={Tick02Icon} size={14} strokeWidth={2} />}
          </div>
        );
      })}
    </div>
  );
}
