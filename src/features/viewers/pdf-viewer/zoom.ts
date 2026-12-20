const LEVELS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const PAGE_GUTTER = 48;
const MAX_FIT_SCALE = 1.25;

export function zoomIn(current: number): number {
  return LEVELS.find((level) => level > current + 0.001) ?? LEVELS[LEVELS.length - 1];
}

export function zoomOut(current: number): number {
  const smaller = LEVELS.filter((level) => level < current - 0.001);
  return smaller[smaller.length - 1] ?? LEVELS[0];
}

export function fitWidthScale(pageWidth: number, containerWidth: number): number {
  if (pageWidth <= 0) return 1;
  return Math.max(0.25, Math.min(MAX_FIT_SCALE, (containerWidth - PAGE_GUTTER) / pageWidth));
}
