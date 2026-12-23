import { Fragment, type Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import type { BlockPick, BlockRange } from "./block-range";
import { edgeBlock, holdsBlocks, isList } from "./block-tree";

export interface BlockLoad {
  nodes: ProseMirrorNode[];
  list: ProseMirrorNode | null;
}

export function loadOf(range: BlockRange): BlockLoad {
  return { nodes: range.nodes, list: isList(range.container) ? range.container : null };
}

function goesStraightIn(container: ProseMirrorNode, load: BlockLoad): boolean {
  if (!isList(container)) return load.list === null;
  return load.list?.type === container.type;
}

function contentFor(container: ProseMirrorNode, load: BlockLoad): Fragment {
  const straight = goesStraightIn(container, load) || load.list === null;
  return Fragment.from(straight ? load.nodes : load.list!.copy(Fragment.from(load.nodes)));
}

export function canPlaceBlocks(doc: ProseMirrorNode, pos: number, load: BlockLoad): boolean {
  if (pos < 0 || pos > doc.content.size) return false;
  const $pos = doc.resolve(pos);
  const container = $pos.parent;
  if (!holdsBlocks(container)) return false;
  const content = contentFor(container, load);
  if (!isList(container) || goesStraightIn(container, load)) return container.canReplace($pos.index(), $pos.index(), content);
  const besideList = $pos.index(-1) + ($pos.index() > 0 ? 1 : 0);
  return $pos.node(-1).canReplace(besideList, besideList, content);
}

export function nearestPlace(doc: ProseMirrorNode, wanted: number, load: BlockLoad, side: "before" | "after"): number | null {
  let pos = wanted;
  while (!canPlaceBlocks(doc, pos, load)) {
    const $pos = doc.resolve(pos);
    if ($pos.depth === 0) return null;
    pos = side === "before" ? $pos.before() : $pos.after();
  }
  return pos;
}

function stepOutOfList(tr: Transaction, pos: number): number {
  const $pos = tr.doc.resolve(pos);
  if ($pos.index() === 0) return $pos.before();
  if (!$pos.nodeAfter) return $pos.after();
  const list = $pos.parent;
  tr.split(pos);
  if (list.type.name === "orderedList") tr.setNodeAttribute(pos + 1, "start", (list.attrs.start ?? 1) + $pos.index());
  return pos + 1;
}

export function joinListsAt(tr: Transaction, pos: number) {
  const { nodeBefore, nodeAfter } = tr.doc.resolve(pos);
  if (nodeBefore && nodeAfter && isList(nodeBefore) && nodeBefore.type === nodeAfter.type) tr.join(pos);
}

export function settleBlocks(tr: Transaction, from: number, to: number): BlockPick {
  const last = tr.doc.resolve(to).nodeBefore!;
  const pick = { anchor: edgeBlock(tr.doc, from, "first"), head: edgeBlock(tr.doc, to - last.nodeSize, "last") };
  const stepsBefore = tr.steps.length;
  joinListsAt(tr, to);
  joinListsAt(tr, from);
  const joins = tr.mapping.slice(stepsBefore);
  return { anchor: joins.map(pick.anchor), head: joins.map(pick.head) };
}

export function placeBlocks(tr: Transaction, wanted: number, load: BlockLoad): BlockPick | null {
  if (load.nodes.length === 0 || !canPlaceBlocks(tr.doc, wanted, load)) return null;
  const container = tr.doc.resolve(wanted).parent;
  const pos = isList(container) && !goesStraightIn(container, load) ? stepOutOfList(tr, wanted) : wanted;
  const content = contentFor(tr.doc.resolve(pos).parent, load);
  tr.insert(pos, content);
  return settleBlocks(tr, pos, pos + content.size);
}
