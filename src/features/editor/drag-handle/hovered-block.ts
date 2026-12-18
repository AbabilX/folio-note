import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

export interface HoveredBlock {
  pos: number;
  node: ProseMirrorNode;
}

const BLOCK_DEPTH_INSIDE_COLUMNS = 3;

export function blockAt(doc: ProseMirrorNode, pos: number): HoveredBlock | null {
  const safe = Math.max(0, Math.min(pos, doc.content.size));
  const $pos = doc.resolve(safe);
  if ($pos.depth === 0) {
    const node = doc.nodeAt(safe) ?? $pos.nodeBefore;
    if (!node) return null;
    return { pos: doc.nodeAt(safe) ? safe : safe - node.nodeSize, node };
  }
  const insideColumn = $pos.node(1).type.name === "columns" && $pos.depth >= BLOCK_DEPTH_INSIDE_COLUMNS;
  const depth = insideColumn ? BLOCK_DEPTH_INSIDE_COLUMNS : 1;
  return { pos: $pos.before(depth), node: $pos.node(depth) };
}
