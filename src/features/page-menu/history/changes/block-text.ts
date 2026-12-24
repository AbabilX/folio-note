import type { JSONContent } from "@tiptap/react";

const TEXT_BLOCKS = new Set(["paragraph", "heading", "codeBlock", "callout", "toggleSummary"]);
export const LEAF_CHARACTER = "\n";

export function isTextBlock(node: JSONContent): boolean {
  return TEXT_BLOCKS.has(node.type ?? "");
}

export function blockText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (!isTextBlock(node) && !node.content) return LEAF_CHARACTER;
  return (node.content ?? []).map(blockText).join("");
}

export function deepText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? []).map(deepText).join(" ");
}
