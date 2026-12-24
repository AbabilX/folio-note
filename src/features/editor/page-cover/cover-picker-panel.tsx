import type { KeyboardEvent } from "react";
import { stepIndex } from "../../../components/center-dialog/model/step-index";
import { GRADIENT_NAMES, type GradientName } from "./model/cover";
import "../text-color/text-colors.css";
import "./gradients.css";
import "./cover-picker.css";

const COLUMNS = 3;

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS };

interface CoverPickerPanelProps {
  current?: GradientName;
  onGradient: (name: GradientName) => void;
  onUpload: () => void;
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const step = STEPS[event.key];
  if (!step) return;
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
  event.preventDefault();
  buttons[stepIndex(buttons.indexOf(document.activeElement as HTMLButtonElement), step, buttons.length)]?.focus();
}

export function CoverPickerPanel({ current, onGradient, onUpload }: CoverPickerPanelProps) {
  return (
    <div className="cover-picker" aria-label="Page cover" onKeyDown={moveFocus}>
      <div className="pm-heading">Gradients</div>
      <div className="cover-swatches">
        {GRADIENT_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            className="cover-swatch"
            data-gradient={name}
            aria-label={`${name} gradient`}
            aria-pressed={name === current}
            title={name}
            onClick={() => onGradient(name)}
          />
        ))}
      </div>
      <button type="button" className="cover-upload" onClick={onUpload}>
        Upload a picture
      </button>
    </div>
  );
}
