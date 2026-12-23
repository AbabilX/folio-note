import type { Node as ProseMirrorNode, ResolvedPos } from "@tiptap/pm/model";
import { canPickChild, isList } from "./block-tree";

export interface BlockPick {
  anchor: number;
  head: number;
}

export interface BlockRange {
  from: number;
  to: number;
  depth: number;
  startIndex: number;
  endIndex: number;
  container: ProseMirrorNode;
  nodes: ProseMirrorNode[];
}

function resolveBlock(doc: ProseMirrorNode, pos: number): ResolvedPos | null {
  if (!Number.isInteger(pos) || pos < 0 || pos >= doc.content.size) return null;
  const $pos = doc.resolve(pos);
  return $pos.textOffset === 0 && canPickChild($pos.parent, $pos.index()) ? $pos : null;
}

export function blockRange(doc: ProseMirrorNode, pick: BlockPick): BlockRange | null {
  const $anchor = resolveBlock(doc, pick.anchor);
  const $head = resolveBlock(doc, pick.head);
  if (!$anchor || !$head) return null;
  const shared = $anchor.sharedDepth(pick.head);
  const depth = $anchor.node(shared).type.name === "columns" ? shared - 1 : shared;
  const container = $anchor.node(depth);
  const startIndex = Math.min($anchor.index(depth), $head.index(depth));
  const endIndex = Math.max($anchor.index(depth), $head.index(depth));
  return {
    from: $anchor.posAtIndex(startIndex, depth),
    to: $anchor.posAtIndex(endIndex + 1, depth),
    depth,
    startIndex,
    endIndex,
    container,
    nodes: container.children.slice(startIndex, endIndex + 1),
  };
}

export function wholeListRange(doc: ProseMirrorNode, range: BlockRange): BlockRange {
  if (!isList(range.container) || range.nodes.length !== range.container.childCount) return range;
  const listPos = range.from - 1;
  return blockRange(doc, { anchor: listPos, head: listPos }) ?? range;
}
