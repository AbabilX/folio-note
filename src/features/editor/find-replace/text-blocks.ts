import type { Node as DocNode } from "@tiptap/pm/model";
import type { TextBlock } from "./find-matches";

const INLINE_NODE_STAND_IN = "\uFFFC";

function blockText(block: DocNode): string {
  let text = "";
  block.forEach((child) => {
    text += child.isText ? (child.text ?? "") : INLINE_NODE_STAND_IN.repeat(child.nodeSize);
  });
  return text;
}

export function readTextBlocks(doc: DocNode): TextBlock[] {
  const blocks: TextBlock[] = [];
  doc.descendants((node, position) => {
    if (!node.isTextblock) return true;
    blocks.push({ text: blockText(node), start: position + 1 });
    return false;
  });
  return blocks;
}
