export type Axis = "none" | "x" | "y";

const AXIS_PICK_DISTANCE = 4;
const EDGE_RESISTANCE = 0.3;
const MAX_THRESHOLD = 70;

export function canSwipeSpaces(spaceCount: number): boolean {
  return spaceCount > 1;
}

export function pickAxis(axis: Axis, deltaX: number, deltaY: number): Axis {
  if (axis !== "none") return axis;
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < AXIS_PICK_DISTANCE) return "none";
  return Math.abs(deltaX) > Math.abs(deltaY) ? "x" : "y";
}

export function followFinger(
  offset: number,
  deltaX: number,
  canGoBack: boolean,
  canGoNext: boolean,
  width: number,
): number {
  let next = offset - deltaX;
  const blocked = (next < 0 && !canGoNext) || (next > 0 && !canGoBack);
  if (blocked) next = offset - deltaX * EDGE_RESISTANCE;
  return Math.max(-width, Math.min(width, next));
}

export function releaseStep(
  offset: number,
  width: number,
  canGoBack: boolean,
  canGoNext: boolean,
  thresholdScale = 1,
): 1 | -1 | 0 {
  const threshold = Math.min(MAX_THRESHOLD, width / 4) * thresholdScale;
  if (offset <= -threshold && canGoNext) return 1;
  if (offset >= threshold && canGoBack) return -1;
  return 0;
}
