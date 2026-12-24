import { clampPosition } from "./cover";

interface Size {
  width: number;
  height: number;
}

const STEP = 2;
const BIG_STEP = 10;

export type RepositionAction = { type: "move"; y: number } | { type: "save" } | { type: "cancel" };

export function hiddenHeight(picture: Size, frame: Size): number {
  if (picture.width === 0) return 0;
  return Math.max(0, (picture.height * frame.width) / picture.width - frame.height);
}

export function draggedPosition(startY: number, deltaPixels: number, hidden: number): number {
  if (hidden <= 0) return startY;
  return clampPosition(startY - (deltaPixels / hidden) * 100);
}

export function repositionKey(key: string, y: number, big: boolean): RepositionAction | null {
  const step = big ? BIG_STEP : STEP;
  if (key === "ArrowDown") return { type: "move", y: clampPosition(y - step) };
  if (key === "ArrowUp") return { type: "move", y: clampPosition(y + step) };
  if (key === "Enter") return { type: "save" };
  if (key === "Escape") return { type: "cancel" };
  return null;
}
