import type { AttachmentKind } from "../../../lib/types";

const UNITS = ["B", "KB", "MB", "GB"];

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < UNITS.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  const rounded = unitIndex === 0 ? size : Math.round(size * 10) / 10;
  return `${rounded} ${UNITS[unitIndex]}`;
}

const LABELS: Record<AttachmentKind, string> = {
  image: "Image",
  pdf: "PDF",
  sheet: "Spreadsheet",
  doc: "Word document",
  other: "File",
};

export function kindLabel(kind: AttachmentKind): string {
  return LABELS[kind] ?? LABELS.other;
}
