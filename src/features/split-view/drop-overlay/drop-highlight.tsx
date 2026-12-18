import type { Box } from "../model/highlight-box";
import "./drop-overlay.css";

export function DropHighlight({ box }: { box: Box }) {
  return (
    <div
      className="sv-drop-highlight"
      aria-hidden
      style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
    />
  );
}
