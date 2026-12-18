import type { ImageAlign } from "../attachment-node/attachment-markdown";

export const MIN_IMAGE_WIDTH = 80;

export type ResizeSide = "left" | "right";
export type WidthPreset = "quarter" | "half" | "original" | "full";

export function clampWidth(width: number, columnWidth: number): number {
  const widest = Math.max(columnWidth, MIN_IMAGE_WIDTH);
  return Math.round(Math.min(Math.max(width, MIN_IMAGE_WIDTH), widest));
}

interface DragInput {
  startWidth: number;
  columnWidth: number;
  deltaX: number;
  side: ResizeSide;
  align: ImageAlign | null;
}

export function draggedWidth({ startWidth, columnWidth, deltaX, side, align }: DragInput): number {
  const growth = side === "right" ? deltaX : -deltaX;
  const bothSides = align === "center" ? 2 : 1;
  return clampWidth(startWidth + growth * bothSides, columnWidth);
}

export function presetWidth(preset: WidthPreset, columnWidth: number): number | null {
  if (preset === "original") return null;
  if (preset === "full") return clampWidth(columnWidth, columnWidth);
  const share = preset === "quarter" ? 0.25 : 0.5;
  return clampWidth(columnWidth * share, columnWidth);
}
