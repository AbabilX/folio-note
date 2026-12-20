import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { ChainedCommands } from "@tiptap/react";

export function blockAtPos(doc: ProseMirrorNode, pos: number): ProseMirrorNode | null {
  if (!Number.isInteger(pos) || pos < 0 || pos >= doc.content.size) return null;
  return doc.nodeAt(pos);
}

export function duplicateBlock(chain: ChainedCommands, doc: ProseMirrorNode, pos: number) {
  const node = blockAtPos(doc, pos);
  if (node) chain.insertContentAt(pos + node.nodeSize, node.toJSON()).run();
}

export function deleteBlock(chain: ChainedCommands, doc: ProseMirrorNode, pos: number) {
  const node = blockAtPos(doc, pos);
  if (node) chain.deleteRange({ from: pos, to: pos + node.nodeSize }).run();
}
