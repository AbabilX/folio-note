import { HugeiconsIcon } from "@hugeicons/react";
import type { GalleryIcon } from "../model/icon-gallery";
import { ICON_COLORS, colorCss, type IconColorName } from "../model/icon-colors";

interface GalleryGridProps {
  icons: GalleryIcon[];
  color: IconColorName;
  onColorChange: (color: IconColorName) => void;
  onPick: (name: string) => void;
}

export function GalleryGrid({ icons, color, onColorChange, onPick }: GalleryGridProps) {
  return (
    <>
      <div className="ip-colors" role="radiogroup" aria-label="Icon color">
        {ICON_COLORS.map((choice) => (
          <button
            key={choice.name}
            role="radio"
            aria-checked={choice.name === color}
            aria-label={choice.name}
            title={choice.name}
            className={`ip-swatch${choice.name === color ? " ip-swatch-on" : ""}`}
            style={{ background: choice.css, color: choice.css }}
            onClick={() => onColorChange(choice.name)}
          />
        ))}
      </div>
      <div className="ip-icon-grid">
        {icons.map((entry) => (
          <button key={entry.name} className="ip-icon-choice" title={entry.words.split(" ")[0]} onClick={() => onPick(entry.name)}>
            <HugeiconsIcon icon={entry.icon} size={20} strokeWidth={1.6} color={colorCss(color)} />
          </button>
        ))}
      </div>
    </>
  );
}
