import { Attachment01Icon, Doc01Icon, Image01Icon, Pdf01Icon, Xls01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { AttachmentKind } from "../../../lib/types";

const KIND_BY_EXTENSION: Record<string, AttachmentKind> = {
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", svg: "image",
  pdf: "pdf",
  xlsx: "sheet", xls: "sheet", csv: "sheet", ods: "sheet",
  docx: "doc",
};

const ICON_BY_KIND: Record<AttachmentKind, IconSvgElement> = {
  image: Image01Icon,
  pdf: Pdf01Icon,
  sheet: Xls01Icon,
  doc: Doc01Icon,
  other: Attachment01Icon,
};

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export function kindFromName(name: string): AttachmentKind {
  return KIND_BY_EXTENSION[extensionOf(name)] ?? "other";
}

/** Upgrades stale `"other"` kinds saved before a format gained viewer support. */
export function resolveAttachmentKind(kind: AttachmentKind, name: string): AttachmentKind {
  return kind === "other" ? kindFromName(name) : kind;
}

export function iconForKind(kind: AttachmentKind): IconSvgElement {
  return ICON_BY_KIND[kind] ?? ICON_BY_KIND.other;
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
