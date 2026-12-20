import type { Node as ProseMirrorNode, Slice } from "@tiptap/pm/model";
import { NodeSelection } from "@tiptap/pm/state";

export interface BlockDragging {
  slice: Slice;
  move: true;
  node: NodeSelection;
}

export function blockDragging(doc: ProseMirrorNode, pos: number): BlockDragging {
  const node = NodeSelection.create(doc, pos);
  return { slice: node.content(), move: true, node };
}
