import { COLOR_NAMES, type ColorName } from "../text-color/color-names";
import type { BlockRange } from "../block-selection/block-range";
import { blocksColor, type ColorMarkName } from "../block-selection/color-blocks";
import "../text-color/text-colors.css";

const ROWS: { mark: ColorMarkName; label: string }[] = [
  { mark: "textColor", label: "Text" },
  { mark: "highlight", label: "Background" },
];

interface ColorRowsProps {
  range: BlockRange;
  onPick: (mark: ColorMarkName, color: ColorName | null) => void;
}

export function ColorRows({ range, onPick }: ColorRowsProps) {
  return ROWS.map(({ mark, label }) => {
    const active = blocksColor(range, mark);
    return (
      <div key={mark} className="color-row block-menu-colors" role="group" aria-label={`${label} colour`}>
        <span className="color-row-label">{label}</span>
        <button type="button" className="color-swatch color-swatch-none" title="Default" aria-label={`${label}: default`} onClick={() => onPick(mark, null)} />
        {COLOR_NAMES.map((color) => (
          <button
            key={color}
            type="button"
            className={`color-swatch color-swatch-${mark}`}
            data-color={color}
            data-active={active === color}
            title={`${label}: ${color}`}
            aria-label={`${label}: ${color}`}
            onClick={() => onPick(mark, color)}
          />
        ))}
      </div>
    );
  });
}
