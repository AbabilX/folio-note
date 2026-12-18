export const MIN_PANE_WIDTH = 280;
export const DEFAULT_RATIO = 0.5;

export function clampRatio(ratio: number, totalWidth: number): number {
  if (!Number.isFinite(ratio) || totalWidth < MIN_PANE_WIDTH * 2) return DEFAULT_RATIO;
  const smallest = MIN_PANE_WIDTH / totalWidth;
  return Math.min(1 - smallest, Math.max(smallest, ratio));
}

export function ratioAt(offsetX: number, totalWidth: number): number {
  if (totalWidth <= 0) return DEFAULT_RATIO;
  return clampRatio(offsetX / totalWidth, totalWidth);
}
