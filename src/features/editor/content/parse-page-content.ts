import type { JSONContent } from "@tiptap/react";

const CELL_TYPES = new Set(["tableCell", "tableHeader"]);

function isWidthList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((width) => typeof width === "number" && Number.isFinite(width) && width > 0);
}

function cleanTableWidths(node: JSONContent): void {
  if (node.type && CELL_TYPES.has(node.type) && node.attrs && node.attrs.colwidth != null && !isWidthList(node.attrs.colwidth)) {
    node.attrs.colwidth = null;
  }
  node.content?.forEach(cleanTableWidths);
}

export function parsePageContent(content: string): JSONContent | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content);
    if (!parsed || parsed.type !== "doc") return null;
    cleanTableWidths(parsed);
    return parsed;
  } catch {
    return null;
  }
}
