import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { BlockRange } from "./block-range";
import { blockNear } from "./block-tree";
import type { BlockChange } from "./move-blocks";
import { loadOf, placeBlocks } from "./place-blocks";
import { posBeside } from "./relocate-blocks";
import { removeBlocks } from "./remove-blocks";

export function deleteBlocks(state: EditorState, range: BlockRange): BlockChange | null {
  const { tr } = state;
  const pos = removeBlocks(tr, range.from, range.to);
  const next = blockNear(tr.doc, pos, "after");
  return next === null ? null : { tr, pick: { anchor: next, head: next } };
}

export function duplicateBlocks(state: EditorState, range: BlockRange): BlockChange | null {
  const { tr } = state;
  const pick = placeBlocks(tr, range.to, loadOf(range));
  return pick && { tr, pick };
}

export function isEmptyLine(node: ProseMirrorNode | null | undefined): boolean {
  return node?.type.name === "paragraph" && node.content.size === 0;
}

export function addEmptyBlock(state: EditorState, blockPos: number, side: "before" | "after", text = ""): Transaction | null {
  const { tr, doc, schema } = state;
  const reuse = side === "after" && isEmptyLine(doc.nodeAt(blockPos));
  const line = schema.nodes.paragraph.create();
  const placed = reuse ? { anchor: blockPos } : placeBlocks(tr, posBeside(doc, blockPos, side), { nodes: [line], list: null });
  if (!placed) return null;
  if (text) tr.insertText(text, placed.anchor + 1);
  return tr.setSelection(TextSelection.create(tr.doc, placed.anchor + 1 + text.length));
}
