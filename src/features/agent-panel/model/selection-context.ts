import type { ContextItem } from "./types";

const MAX_EXCERPT_CHARS = 8000;
const CHIP_PREVIEW_GRAPHEMES = 28;

function sliceGraphemes(text: string, limit: number): { value: string; truncated: boolean } {
  const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  if (!segmenter) {
    const units = Array.from(text);
    return units.length > limit ? { value: units.slice(0, limit).join(""), truncated: true } : { value: text, truncated: false };
  }
  let count = 0;
  let end = 0;
  for (const part of segmenter.segment(text)) {
    if (count >= limit) return { value: text.slice(0, end), truncated: true };
    count += 1;
    end = part.index + part.segment.length;
  }
  return { value: text, truncated: false };
}

function sliceByCodeUnits(text: string, maxUnits: number): string {
  const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  if (!segmenter) {
    let out = "";
    for (const char of Array.from(text)) {
      if (out.length + char.length > maxUnits) break;
      out += char;
    }
    return out;
  }
  let end = 0;
  for (const part of segmenter.segment(text)) {
    const next = part.index + part.segment.length;
    if (next > maxUnits) break;
    end = next;
  }
  return text.slice(0, end);
}

export function trimExcerpt(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return "";
  if (cleaned.length <= MAX_EXCERPT_CHARS) return cleaned;
  return `${sliceByCodeUnits(cleaned, MAX_EXCERPT_CHARS)}…`;
}

export function contextKey(item: Pick<ContextItem, "id" | "excerpt" | "key">): string {
  if (item.key) return item.key;
  if (!item.excerpt) return `page:${item.id}`;
  return `excerpt:${item.id}:${item.excerpt}`;
}

export function contextChipLabel(item: Pick<ContextItem, "title" | "excerpt">): string {
  const title = item.title || "Untitled";
  if (!item.excerpt) return title;
  const singleLine = item.excerpt.replace(/\s+/g, " ").trim();
  const preview = sliceGraphemes(singleLine, CHIP_PREVIEW_GRAPHEMES);
  return `${title} · "${preview.value}${preview.truncated ? "…" : ""}"`;
}
