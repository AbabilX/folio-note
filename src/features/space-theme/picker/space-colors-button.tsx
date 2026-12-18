import { useSpacesStore } from "../../../stores/spaces-store";
import { gradientStops } from "../model/chrome-paint";
import { parseSpaceTheme } from "../model/space-theme";
import { openThemePicker } from "./picker-store";

export function SpaceColorsButton() {
  const space = useSpacesStore((state) => state.spaces.find((item) => item.id === state.activeSpaceId));
  if (!space) return null;
  const [first, second, third] = gradientStops(parseSpaceTheme(space.theme).colors);

  return (
    <button
      className="tp-open"
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        openThemePicker(space.id, { x: box.left, y: box.top, width: box.width, height: box.height });
      }}
    >
      <span className="tp-open-swatch" style={{ background: `linear-gradient(135deg, ${first}, ${second}, ${third})` }} />
      Edit {space.name}
    </button>
  );
}
