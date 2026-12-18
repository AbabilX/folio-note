export type ImageAlign = "left" | "center" | "right";

const ALIGNMENTS: string[] = ["left", "center", "right"];
const MAX_WIDTH = 10_000;

export interface AttachmentLinkParts {
  id: string;
  name: string;
  width: number | null;
  align: string | null;
  caption: string | null;
}

export function validWidth(width: unknown): number | null {
  if (typeof width !== "number" || !Number.isFinite(width)) return null;
  const rounded = Math.round(width);
  return rounded >= 1 && rounded <= MAX_WIDTH ? rounded : null;
}

export function validAlign(align: unknown): ImageAlign | null {
  return typeof align === "string" && ALIGNMENTS.includes(align) ? (align as ImageAlign) : null;
}

export function cleanCaption(caption: unknown): string | null {
  if (typeof caption !== "string") return null;
  const flat = caption.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").trim();
  return flat || null;
}

function attachmentHref(id: string, width: number | null, align: ImageAlign | null): string {
  const parts = [width ? `w=${width}` : "", align ? `a=${align}` : ""].filter(Boolean);
  return parts.length ? `attachment:${id}#${parts.join("&")}` : `attachment:${id}`;
}

function linkTitle(caption: string | null): string {
  if (!caption) return "";
  return ` "${caption.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export function attachmentMarkdown(parts: AttachmentLinkParts): string {
  const name = parts.name.replace(/[[\]]/g, "");
  const href = attachmentHref(parts.id, validWidth(parts.width), validAlign(parts.align));
  return `[📎 ${name}](${href}${linkTitle(cleanCaption(parts.caption))})`;
}

export function readAttachmentHref(href: string): { id: string; width: number | null; align: ImageAlign | null } | null {
  if (!href.startsWith("attachment:")) return null;
  const [rawId, fragment = ""] = href.slice("attachment:".length).split("#", 2);
  const id = rawId.trim();
  if (!id) return null;
  const values = new Map(fragment.split("&").map((part) => part.split("=", 2) as [string, string]));
  const width = /^\d+$/.test(values.get("w") ?? "") ? validWidth(Number(values.get("w"))) : null;
  return { id, width, align: validAlign(values.get("a")) };
}
