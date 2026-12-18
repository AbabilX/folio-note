export type DropZone = "left" | "right" | "center";

export interface PaneBox {
  left: number;
  width: number;
}

const EDGE_SHARE = 0.3;

export function dropZoneFor(cursorX: number, paneRect: PaneBox, paneCount: number): DropZone {
  if (paneCount >= 2 || paneRect.width <= 0) return "center";
  const share = (cursorX - paneRect.left) / paneRect.width;
  if (share < EDGE_SHARE) return "left";
  if (share > 1 - EDGE_SHARE) return "right";
  return "center";
}
