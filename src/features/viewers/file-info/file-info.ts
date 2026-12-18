import type { AttachmentKind } from "../../../lib/types";

const KIND_BY_EXTENSION: Record<string, AttachmentKind> = {
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", svg: "image",
  pdf: "pdf",
  xlsx: "sheet", xls: "sheet", csv: "sheet", ods: "sheet",
};

const ICON_BY_KIND: Record<AttachmentKind, string> = {
  image: "🖼️",
  pdf: "📕",
  sheet: "📊",
  other: "📎",
};

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export function kindFromName(name: string): AttachmentKind {
  return KIND_BY_EXTENSION[extensionOf(name)] ?? "other";
}

export function iconForKind(kind: AttachmentKind): string {
  return ICON_BY_KIND[kind];
}

export function formatSize(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = Math.round(value * 100) / 100;
  return `${rounded} ${units[unit]}`;
}
