import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

const LISTS = new Set(["bulletList", "orderedList", "taskList"]);
const ITEMS = new Set(["listItem", "taskItem"]);
const BLOCK_HOLDERS = new Set(["doc", "columns", "column", "details", ...LISTS, ...ITEMS]);

export const isList = (node: ProseMirrorNode) => LISTS.has(node.type.name);
export const isListItem = (node: ProseMirrorNode) => ITEMS.has(node.type.name);
export const holdsBlocks = (node: ProseMirrorNode) => BLOCK_HOLDERS.has(node.type.name);

export function canPickChild(parent: ProseMirrorNode, index: number): boolean {
  if (index < 0 || index >= parent.childCount || !holdsBlocks(parent) || parent.type.name === "columns") return false;
  const firstChildIsItsTitle = parent.type.name === "details" || isListItem(parent);
  return index > 0 || !firstChildIsItsTitle;
}

function isBlock(parent: ProseMirrorNode, index: number): boolean {
  return canPickChild(parent, index) && !isList(parent.child(index));
}

export function edgeBlock(doc: ProseMirrorNode, pos: number, edge: "first" | "last"): number {
  const node = doc.nodeAt(pos);
  if (!node || !isList(node)) return pos;
  return edge === "first" ? pos + 1 : pos + node.nodeSize - 1 - node.lastChild!.nodeSize;
}

function blockBeside(doc: ProseMirrorNode, pos: number): number | null {
  const $pos = doc.resolve(pos);
  if (canPickChild($pos.parent, $pos.index())) return edgeBlock(doc, pos, "first");
  if ($pos.nodeBefore && canPickChild($pos.parent, $pos.index() - 1)) return edgeBlock(doc, pos - $pos.nodeBefore.nodeSize, "last");
  return null;
}

export function blockPosAt(doc: ProseMirrorNode, wanted: number): number | null {
  const pos = Math.max(0, Math.min(wanted, doc.content.size));
  const $pos = doc.resolve(pos);
  let found: number | null = null;
  for (let depth = 1; depth <= $pos.depth && holdsBlocks($pos.node(depth - 1)); depth++) {
    if (isBlock($pos.node(depth - 1), $pos.index(depth - 1))) found = $pos.before(depth);
  }
  return blockBeside(doc, pos) ?? found;
}

export function blockNear(doc: ProseMirrorNode, wanted: number, prefer: "after" | "before"): number | null {
  const pos = Math.max(0, Math.min(wanted, doc.content.size));
  const $pos = doc.resolve(pos);
  const { nodeBefore } = $pos;
  if (prefer === "before" && nodeBefore && canPickChild($pos.parent, $pos.index() - 1)) {
    return edgeBlock(doc, pos - nodeBefore.nodeSize, "last");
  }
  return blockPosAt(doc, pos);
}

export function visibleBlocks(doc: ProseMirrorNode, isClosed: (pos: number) => boolean = () => false): number[] {
  const found: number[] = [];
  doc.descendants((node, pos, parent, index) => {
    if (parent && isBlock(parent, index) && node.type.name !== "columns") found.push(pos);
    if (node.type.name === "details" && isClosed(pos)) return false;
    return holdsBlocks(node);
  });
  return found;
}
