import { THEME_MODES, type ThemeMode } from "../model/space-theme";
import { PickerIcon } from "./picker-icon";

const LABELS: Record<ThemeMode, string> = { auto: "Follow the app", light: "Light", dark: "Dark" };

export function ModeSwitch({ mode, onChange }: { mode: ThemeMode; onChange: (mode: ThemeMode) => void }) {
  return (
    <div className="tp-modes" role="radiogroup" aria-label="Brightness">
      {THEME_MODES.map((option) => (
        <button
          key={option}
          role="radio"
          aria-checked={option === mode}
          aria-label={LABELS[option]}
          title={LABELS[option]}
          className={`tp-mode${option === mode ? " tp-mode-on" : ""}`}
          onClick={() => onChange(option)}
        >
          <PickerIcon name={option} />
        </button>
      ))}
    </div>
  );
}
