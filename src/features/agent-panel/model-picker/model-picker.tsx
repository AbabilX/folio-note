import { useEffect } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { effortFor } from "../model/effort";
import { PickerList } from "./picker-list";
import { ReasoningPopover } from "./reasoning-popover";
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

  const editing = state.editAnchor && state.activeRow;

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
          listRef={state.listRef}
          rowRefs={state.rowRefs}
          hover={state.setActive}
          choose={state.choose}
          edit={state.openEdit}
          reset={state.resetRow}
        />
      </div>
      {editing && state.editAnchor && state.activeRow && (
        <ReasoningPopover
          anchor={state.editAnchor}
          effort={effortFor(state.prefs, state.activeRow.agentId, state.activeRow.modelId)}
          allowWrites={state.prefs.allowWrites}
          activeIndex={state.sideIndex}
          hover={state.setSideIndex}
          apply={state.applySide}
        />
      )}
    </div>,
    document.body,
  );
}
