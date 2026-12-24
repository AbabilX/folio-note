import type { JSONContent } from "@tiptap/react";
import { parsePageContent } from "../content/parse-page-content";

const LIMIT = 300;

function inlineText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(inlineText).join("");
}

function holdsBlocks(node: JSONContent): boolean {
  return (node.content ?? []).some((child) => child.type !== "text" && child.content !== undefined);
}

function collectLines(node: JSONContent, lines: string[], size: { total: number }) {
  if (size.total > LIMIT) return;
  if (holdsBlocks(node)) {
    node.content?.forEach((child) => collectLines(child, lines, size));
    return;
  }
  const line = inlineText(node).trim();
  if (!line) return;
  lines.push(line);
  size.total += line.length;
}

function shorten(text: string): string {
  if (Array.from(text).length <= LIMIT) return text;
  let kept = "";
  let count = 0;
  for (const { segment } of new Intl.Segmenter().segment(text)) {
    count += Array.from(segment).length;
    if (count > LIMIT - 1) break;
    kept += segment;
  }
  return `${kept}…`;
}

export function previewExcerpt(content: string): string {
  const doc = parsePageContent(content);
  if (!doc) return "";
  const lines: string[] = [];
  collectLines(doc, lines, { total: 0 });
  return shorten(lines.join("\n"));
}
