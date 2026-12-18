import type { DropZone } from "./drop-zone";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function highlightBox(part: DropZone, pane: Box, container: Box): Box {
  const left = pane.left - container.left;
  const top = pane.top - container.top;
  if (part === "center") return { left, top, width: pane.width, height: pane.height };
  const half = pane.width / 2;
  return { left: part === "left" ? left : left + half, top, width: half, height: pane.height };
}
