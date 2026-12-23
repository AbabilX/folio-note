import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { NodeSelection, type EditorState } from "@tiptap/pm/state";
import { blockRange, type BlockPick } from "./block-range";
import { blockPosAt, canPickChild, edgeBlock, isList, visibleBlocks } from "./block-tree";
import type { MoveDirection } from "./move-blocks";

type IsClosed = (pos: number) => boolean;

const single = (pos: number): BlockPick => ({ anchor: pos, head: pos });

function blockBeyond(doc: ProseMirrorNode, from: number, to: number, direction: MoveDirection, isClosed?: IsClosed): number | null {
  const blocks = visibleBlocks(doc, isClosed);
  const found = direction === "up" ? blocks.filter((pos) => pos < from).pop() : blocks.find((pos) => pos >= to);
  return found ?? null;
}

export function movePick(doc: ProseMirrorNode, pick: BlockPick, direction: MoveDirection, isClosed?: IsClosed): BlockPick | null {
  const range = blockRange(doc, pick);
  if (!range) return null;
  const isOne = pick.anchor === pick.head;
  const beyond = blockBeyond(doc, range.from, isOne ? pick.head + 1 : range.to, direction, isClosed);
  if (beyond !== null) return single(beyond);
  return isOne ? null : single(pick.head);
}

export function extendPick(doc: ProseMirrorNode, pick: BlockPick, direction: MoveDirection, isClosed?: IsClosed): BlockPick | null {
  const range = blockRange(doc, pick);
  if (!range) return null;
  const step = direction === "up" ? -1 : 1;
  const anchorIndex = doc.resolve(pick.anchor).index(range.depth);
  const headIndex = anchorIndex === range.startIndex ? range.endIndex : range.startIndex;
  const nextIndex = headIndex + step;
  if (nextIndex === anchorIndex) return single(pick.anchor);
  if (canPickChild(range.container, nextIndex)) {
    const head = doc.resolve(range.from).posAtIndex(nextIndex, range.depth);
    return { anchor: pick.anchor, head: edgeBlock(doc, head, direction === "up" ? "first" : "last") };
  }
  const beyond = blockBeyond(doc, range.from, range.to, direction, isClosed);
  return beyond === null ? null : { anchor: pick.anchor, head: beyond };
}

export function outerPick(doc: ProseMirrorNode, pick: BlockPick): BlockPick | null {
  const range = blockRange(doc, pick);
  if (!range) return null;
  const $from = doc.resolve(range.from);
  for (let depth = range.depth; depth > 0; depth--) {
    if (canPickChild($from.node(depth - 1), $from.index(depth - 1)) && !isList($from.node(depth))) return single($from.before(depth));
  }
  return null;
}

export function pickAll(doc: ProseMirrorNode): BlockPick {
  return { anchor: 0, head: doc.content.size - doc.lastChild!.nodeSize };
}

export function pickFromSelection(state: EditorState): BlockPick | null {
  const { $anchor, $head } = state.selection;
  const anchor = blockPosAt(state.doc, $anchor.pos);
  const head = state.selection instanceof NodeSelection ? anchor : blockPosAt(state.doc, $head.pos);
  return anchor === null || head === null ? null : { anchor, head };
}
