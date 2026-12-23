import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorState, Selection, Transaction } from "@tiptap/pm/state";
import { StepMap } from "@tiptap/pm/transform";
import { wholeListRange, type BlockPick, type BlockRange } from "./block-range";
import { canPickChild, edgeBlock, isList } from "./block-tree";
import { relocateBlocks } from "./relocate-blocks";

export type MoveDirection = "up" | "down";

export interface BlockChange {
  tr: Transaction;
  pick: BlockPick;
}

function targetPastSibling(doc: ProseMirrorNode, inside: number, depth: number, sibling: number, direction: MoveDirection): number | null {
  const $inside = doc.resolve(inside);
  if (canPickChild($inside.node(depth), sibling)) return $inside.posAtIndex(direction === "up" ? sibling : sibling + 1, depth);
  return targetOutside(doc, inside, depth, direction);
}

function targetOutside(doc: ProseMirrorNode, inside: number, depth: number, direction: MoveDirection): number | null {
  if (depth === 0) return null;
  const $inside = doc.resolve(inside);
  const container = $inside.node(depth);
  const outer = depth - 1;
  if (isList(container)) return targetPastSibling(doc, inside, outer, $inside.index(outer) + (direction === "up" ? -1 : 1), direction);
  const leaving = container.type.name === "column" ? outer : depth;
  return direction === "up" ? $inside.before(leaving) : $inside.after(leaving);
}

function keepSelectionOnBlocks(tr: Transaction, selection: Selection, range: BlockRange, shift: number) {
  if (selection.from < range.from || selection.to > range.to) return;
  tr.setSelection(selection.map(tr.doc, StepMap.offset(shift)));
}

export function relocateWithSelection(state: EditorState, range: BlockRange, target: number): BlockChange | null {
  const { tr } = state;
  const pick = relocateBlocks(tr, range, target);
  if (!pick) return null;
  keepSelectionOnBlocks(tr, state.selection, range, pick.anchor - edgeBlock(state.doc, range.from, "first"));
  return { tr, pick };
}

export function moveBlocks(state: EditorState, picked: BlockRange, direction: MoveDirection): BlockChange | null {
  const range = wholeListRange(state.doc, picked);
  const sibling = direction === "up" ? range.startIndex - 1 : range.endIndex + 1;
  const target = targetPastSibling(state.doc, range.from, range.depth, sibling, direction);
  return target === null ? null : relocateWithSelection(state, range, target);
}
