import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import type { BlockPick, BlockRange } from "./block-range";
import { loadOf, placeBlocks } from "./place-blocks";
import { removeBlocks } from "./remove-blocks";

export function posBeside(doc: ProseMirrorNode, blockPos: number, side: "before" | "after"): number {
  return side === "before" ? blockPos : blockPos + (doc.nodeAt(blockPos)?.nodeSize ?? 0);
}

export function relocateBlocks(tr: Transaction, range: BlockRange, target: number): BlockPick | null {
  if (target >= range.from && target <= range.to) return null;
  const placed = placeBlocks(tr, target, loadOf(range));
  if (!placed) return null;
  const stepsBefore = tr.steps.length;
  removeBlocks(tr, tr.mapping.map(range.from, 1), tr.mapping.map(range.to, -1));
  const removal = tr.mapping.slice(stepsBefore);
  return { anchor: removal.map(placed.anchor, 1), head: removal.map(placed.head, 1) };
}
