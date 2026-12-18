import { useState } from "react";
import { gradientStops } from "../model/chrome-paint";
import { PickerIcon } from "../picker/picker-icon";
import { PRESETS, PRESETS_PER_PAGE, type ThemePreset } from "./presets";

interface PresetRowProps {
  current: string[];
  paint: (colors: string[]) => string[];
  onPick: (preset: ThemePreset) => void;
}

const PAGE_COUNT = Math.ceil(PRESETS.length / PRESETS_PER_PAGE);

export function PresetRow({ current, paint, onPick }: PresetRowProps) {
  const [page, setPage] = useState(0);
  const shown = PRESETS.slice(page * PRESETS_PER_PAGE, (page + 1) * PRESETS_PER_PAGE);
  const currentKey = current.join();

  return (
    <div className="tp-presets">
      <button className="tp-page" aria-label="Previous colors" disabled={page === 0} onClick={() => setPage(page - 1)}>
        <PickerIcon name="back" size={13} />
      </button>
      {shown.map((preset) => {
        const [first, second, third] = gradientStops(paint(preset.colors));
        return (
          <button
            key={preset.name}
            title={preset.name}
            aria-label={preset.name}
            className={`tp-swatch${preset.colors.join() === currentKey ? " tp-swatch-on" : ""}`}
            style={{ background: `linear-gradient(135deg, ${first}, ${second}, ${third})` }}
            onClick={() => onPick(preset)}
          />
        );
      })}
      <button className="tp-page" aria-label="More colors" disabled={page >= PAGE_COUNT - 1} onClick={() => setPage(page + 1)}>
        <PickerIcon name="next" size={13} />
      </button>
    </div>
  );
}
