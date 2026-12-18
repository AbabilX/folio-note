import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { useThemeDraft } from "../apply/draft-store";
import { useAppThemeKind } from "../apply/use-chrome-style";
import { DotGrid } from "../dot-grid/dot-grid";
import { chromeColors } from "../model/chrome-paint";
import { addColor, cycleColors, removeColorAt, withPreset } from "../model/edit-theme";
import { MAX_COLORS } from "../model/space-theme";
import { PresetRow } from "../presets/preset-row";
import { AngleDial } from "./angle-dial";
import { GrainSlider } from "./grain-slider";
import { ModeSwitch } from "./mode-switch";
import { usePickerStore } from "./picker-store";
import { PickerIcon } from "./picker-icon";
import "./picker.css";
import "./picker-tune.css";

const POPOVER_WIDTH = 300;

export function ThemePickerPopover() {
  const at = usePickerStore((state) => state.at);
  const close = usePickerStore((state) => state.close);
  const theme = useThemeDraft((state) => state.theme);
  const change = useThemeDraft((state) => state.change);
  const appKind = useAppThemeKind();
  const [selected, setSelected] = useState(0);
  const { popupRef: boxRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(at ?? { x: 0, y: 0 }, { preferred: "right" });

  useEffect(() => {
    if (!at) return;
    function onMouseDown(event: MouseEvent) {
      if (!boxRef.current?.contains(event.target as Node)) close(true);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close(true);
    }
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [at, close]);

  if (!at || !theme) return null;
  const chosen = Math.min(selected, theme.colors.length - 1);
  const paint = (colors: string[]) => chromeColors({ ...theme, colors }, appKind);

  return createPortal(
    <div ref={boxRef} className="tp" style={{ ...hiddenStyle, width: POPOVER_WIDTH }} role="dialog" aria-label="Space colors">
      <ModeSwitch mode={theme.mode} onChange={(mode) => change({ ...theme, mode })} />
      <DotGrid theme={theme} shownColors={paint(theme.colors)} selected={chosen} onSelect={setSelected} onChange={change} />
      <div className="tp-count">
        <button className="tp-round" aria-label="Add a color" disabled={theme.colors.length >= MAX_COLORS} onClick={() => change(addColor(theme))}>
          <PickerIcon name="plus" />
        </button>
        <button className="tp-round" aria-label="Remove the chosen color" disabled={theme.colors.length <= 1} onClick={() => change(removeColorAt(theme, chosen))}>
          <PickerIcon name="minus" />
        </button>
        <button className="tp-round" aria-label="Change the color order" disabled={theme.colors.length <= 1} onClick={() => change(cycleColors(theme))}>
          <PickerIcon name="cycle" />
        </button>
      </div>
      {theme.colors.length < MAX_COLORS && <p className="tp-hint">Click the grid to add a color, drag to move it</p>}
      <PresetRow current={theme.colors} paint={paint} onPick={(preset) => change(withPreset(theme, preset))} />
      <div className="tp-tune">
        <GrainSlider value={theme.grain} onChange={(grain) => change({ ...theme, grain })} />
        <AngleDial value={theme.angle} onChange={(angle) => change({ ...theme, angle })} />
      </div>
      <div className="tp-actions">
        <button className="tp-cancel" onClick={() => close(false)}>Cancel</button>
        <button className="tp-done" onClick={() => close(true)}>Done</button>
      </div>
    </div>,
    document.body,
  );
}
