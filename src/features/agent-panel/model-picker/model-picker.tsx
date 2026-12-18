import { useEffect } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon, Settings01Icon } from "@hugeicons/core-free-icons";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { PickerList } from "./picker-list";
import { SidePopover } from "./side-popover";
import { usePickerState } from "./use-picker-state";
import "./model-picker.css";

interface ModelPickerProps {
  anchor: PopupAnchor;
  close: () => void;
}

export function ModelPicker({ anchor, close }: ModelPickerProps) {
  const state = usePickerState(close);
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { preferred: "above", maxHeightLimit: 420 });

  useEffect(() => {
    function onPointer(event: PointerEvent) {
      if (!(event.target as Element).closest("[data-model-picker]")) close();
    }
    window.addEventListener("pointerdown", onPointer, true);
    return () => window.removeEventListener("pointerdown", onPointer, true);
  }, [close]);

  return createPortal(
    <div onKeyDown={state.onKeyDown}>
      <div className="mp-popover mp-main" data-model-picker ref={popupRef} style={hiddenStyle}>
        <label className="mp-search">
          <HugeiconsIcon icon={Search01Icon} size={14} strokeWidth={1.8} />
          <input
            autoFocus
            placeholder="Search models"
            value={state.query}
            onChange={(event) => state.changeQuery(event.target.value)}
          />
        </label>
        <PickerList
          rows={state.rows}
          active={state.active}
          canReset={state.canReset}
          listRef={state.listRef}
          rowRefs={state.rowRefs}
          hover={state.setActive}
          chooseValue={state.chooseValue}
          chooseAgent={state.chooseAgent}
          edit={state.openEdit}
          reset={state.resetRow}
        />
        <div className="mp-foot">
          <button type="button" className="mp-row mp-foot-btn" onClick={state.openSetup}>
            <HugeiconsIcon icon={Settings01Icon} size={13} strokeWidth={1.8} />
            <span className="mp-row-name">Agent setup & keys</span>
          </button>
        </div>
      </div>
      {state.editAnchor && (
        <SidePopover
          anchor={state.editAnchor}
          rows={state.sideRows}
          activeIndex={state.sideIndex}
          hover={state.setSideIndex}
          apply={state.applySide}
        />
      )}
    </div>,
    document.body,
  );
}
