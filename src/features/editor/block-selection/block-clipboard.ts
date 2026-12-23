import { Fragment, Slice } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { BlockRange } from "./block-range";
import { pickedRange, showPick } from "./block-selection-plugin";
import { blockPosAt, holdsBlocks, isList } from "./block-tree";
import { addEmptyBlock, isEmptyLine } from "./edit-blocks";
import type { BlockChange } from "./move-blocks";
import { loadOf, nearestPlace, placeBlocks, type BlockLoad } from "./place-blocks";
import { removeBlocks } from "./remove-blocks";

export function sliceOfBlocks(range: BlockRange): Slice {
  const { nodes, list } = loadOf(range);
  return new Slice(Fragment.from(list ? list.copy(Fragment.from(nodes)) : nodes), 0, 0);
}

function loadFromSlice(slice: Slice): BlockLoad | null {
  const nodes = slice.content.content;
  if (slice.openStart || slice.openEnd || nodes.length === 0 || nodes.some((node) => node.isInline)) return null;
  const onlyList = nodes.length === 1 && isList(nodes[0]) ? nodes[0] : null;
  return onlyList ? { nodes: [...onlyList.children], list: onlyList } : { nodes: [...nodes], list: null };
}

function cursorBlockPos(state: EditorState): number | null {
  const { $head } = state.selection;
  const inPlainBlock = $head.parent.isTextblock && !$head.parent.type.spec.code && holdsBlocks($head.node(-1));
  return inPlainBlock ? blockPosAt(state.doc, $head.pos) : null;
}

export function pasteBlocks(state: EditorState, slice: Slice): BlockChange | null {
  const load = loadFromSlice(slice);
  const picked = pickedRange(state);
  const cursorBlock = picked ? null : cursorBlockPos(state);
  if (!load || (!picked && cursorBlock === null)) return null;
  const current = cursorBlock === null ? null : state.doc.nodeAt(cursorBlock);
  const below = picked ? picked.to : cursorBlock! + current!.nodeSize;
  const target = nearestPlace(state.doc, below, load, "after");
  const { tr } = state;
  const pick = target === null ? null : placeBlocks(tr, target, load);
  if (!pick) return null;
  if (!isEmptyLine(current) || target !== below) return { tr, pick };
  const stepsBefore = tr.steps.length;
  removeBlocks(tr, cursorBlock!, below);
  const removal = tr.mapping.slice(stepsBefore);
  return { tr, pick: { anchor: removal.map(pick.anchor, 1), head: removal.map(pick.head, 1) } };
}

export function lineAfterBlocks(state: EditorState): Transaction | null {
  const range = pickedRange(state);
  const lastBlock = range && range.to - range.nodes[range.nodes.length - 1].nodeSize;
  const tr = lastBlock === null ? null : addEmptyBlock(state, lastBlock, "after");
  return tr && showPick(tr, null);
}
