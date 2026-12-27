import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { RefreshIcon, Settings01Icon } from "@hugeicons/core-free-icons";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { AgentRows } from "./agent-rows";
import { PickerList } from "./picker-list";
import { pickerSections } from "./picker-sections";
import { SidePopover } from "./side-popover";
import { usePickerState } from "./use-picker-state";
import "./model-picker.css";
import "./picker-rows.css";
import { LiquidFill } from "../../../components/liquid-fill";

interface ModelPickerProps {
  anchor: PopupAnchor;
  close: () => void;
}

export function ModelPicker({ anchor, close }: ModelPickerProps) {
  const state = usePickerState(close);
  const { models, agents } = pickerSections(state.rows);
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { preferred: "above", maxHeightLimit: 440 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    containerRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function onPointer(event: PointerEvent) {
      if (!(event.target as Element).closest("[data-model-picker]")) close();
    }
    window.addEventListener("pointerdown", onPointer, true);
    return () => window.removeEventListener("pointerdown", onPointer, true);
  }, [close]);

  return createPortal(
    <div ref={containerRef} tabIndex={-1} className="mp-root" onKeyDown={state.onKeyDown}>
      <div className="mp-popover mp-main" role="menu" aria-label="Model and agent" data-model-picker ref={popupRef} style={hiddenStyle}>
        <div className="mp-topbar">
          <span className="mp-topbar-title">Model</span>
          <button
            type="button"
            className="mp-refresh"
            disabled={!state.canRefresh}
            aria-label="Refresh models"
            title={state.canRefresh ? "Refresh models" : "Cannot refresh while agent is busy"}
            onClick={() => void state.refreshModels()}
          >
            {state.refreshing ? <LiquidFill size="xs" label="Refreshing models" /> : <HugeiconsIcon icon={RefreshIcon} size={14} strokeWidth={1.8} />}
          </button>
        </div>
        <PickerList
          models={models}
          active={state.active}
          submenuRowIndex={state.submenuRowIndex}
          listRef={state.listRef}
          rowRefs={state.rowRefs}
          hover={state.hoverRow}
          chooseValue={state.chooseValue}
        />
        <AgentRows agents={agents} active={state.active} rowRefs={state.rowRefs} hover={state.hoverRow} chooseAgent={state.chooseAgent} />
        <div className="mp-foot">
          <button type="button" className="mp-row mp-foot-btn" onClick={state.openSetup}>
            <span className="mp-brand-slot" style={{ width: 15, height: 15 }} aria-hidden="true">
              <HugeiconsIcon icon={Settings01Icon} size={14} strokeWidth={1.8} />
            </span>
            <span className="mp-row-label">Agent setup & keys</span>
          </button>
        </div>
      </div>
      {state.editAnchor && (
        <SidePopover
          anchor={state.editAnchor}
          rows={state.sideRows}
          activeIndex={state.sideIndex}
          hover={state.setSideIndex}
          onPointerEnter={state.enterSidePopover}
          apply={state.applySide}
        />
      )}
    </div>,
    document.body,
  );
}
