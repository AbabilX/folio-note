import type { JSONContent } from "@tiptap/react";
import { isTextBlock } from "./block-text";

const BLOCK_LIMIT = 2000;
const CHARACTER_LIMIT = 300_000;

function measure(node: JSONContent, size: { blocks: number; characters: number }) {
  if (node.type === "text") {
    size.characters += node.text?.length ?? 0;
    return;
  }
  if (isTextBlock(node) || (!node.content && node.type !== "doc")) size.blocks += 1;
  node.content?.forEach((child) => measure(child, size));
}

function tooLarge(doc: JSONContent | null): boolean {
  const size = { blocks: 0, characters: 0 };
  if (doc) measure(doc, size);
  return size.blocks > BLOCK_LIMIT || size.characters > CHARACTER_LIMIT;
}

export function tooLargeToCompare(before: JSONContent | null, after: JSONContent | null): boolean {
  return tooLarge(before) || tooLarge(after);
}
