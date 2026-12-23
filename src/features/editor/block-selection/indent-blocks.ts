import { Fragment, type Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";
import type { BlockRange } from "./block-range";
import { isList, isListItem } from "./block-tree";
import { relocateWithSelection, type BlockChange } from "./move-blocks";
import { placeBlocks } from "./place-blocks";

export function indentBlocks(state: EditorState, range: BlockRange): BlockChange | null {
  if (!isList(range.container) || range.startIndex === 0) return null;
  const itemAbove = range.container.child(range.startIndex - 1);
  const nestedAlready = itemAbove.lastChild?.type === range.container.type;
  return relocateWithSelection(state, range, range.from - (nestedAlready ? 2 : 1));
}

function childrenAfter(list: ProseMirrorNode, item: ProseMirrorNode, listIndex: number, lastPicked: number): ProseMirrorNode[] {
  const laterItems = list.children.slice(lastPicked + 1);
  const laterBlocks = item.children.slice(listIndex + 1);
  return laterItems.length ? [list.copy(Fragment.from(laterItems)), ...laterBlocks] : laterBlocks;
}

function childrenBefore(list: ProseMirrorNode, item: ProseMirrorNode, listIndex: number, firstPicked: number): ProseMirrorNode[] {
  const earlierItems = list.children.slice(0, firstPicked);
  const earlierBlocks = item.children.slice(0, listIndex);
  return earlierItems.length ? [...earlierBlocks, list.copy(Fragment.from(earlierItems))] : earlierBlocks;
}

export function outdentBlocks(state: EditorState, range: BlockRange): BlockChange | null {
  const list = range.container;
  const $from = state.doc.resolve(range.from);
  if (!isList(list) || !isListItem($from.node(range.depth - 1))) return null;
  const item = $from.node(range.depth - 1);
  const itemPos = $from.before(range.depth - 1);
  const listIndex = $from.index(range.depth - 1);
  const last = range.nodes[range.nodes.length - 1];
  const adopting = last.copy(last.content.append(Fragment.from(childrenAfter(list, item, listIndex, range.endIndex))));
  const staying = item.copy(Fragment.from(childrenBefore(list, item, listIndex, range.startIndex)));
  const { tr } = state;
  tr.replaceWith(itemPos, itemPos + item.nodeSize, staying);
  const pick = placeBlocks(tr, itemPos + staying.nodeSize, { nodes: [...range.nodes.slice(0, -1), adopting], list });
  return pick && { tr, pick };
}
