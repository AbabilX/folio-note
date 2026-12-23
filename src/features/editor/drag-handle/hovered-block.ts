import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorView } from "@tiptap/pm/view";
import { blockPosAt } from "../block-selection/block-tree";

export interface HoveredBlock {
  pos: number;
  node: ProseMirrorNode;
}

export function blockAt(doc: ProseMirrorNode, pos: number): HoveredBlock | null {
  const blockPos = blockPosAt(doc, pos);
  const node = blockPos === null ? null : doc.nodeAt(blockPos);
  return blockPos === null || !node ? null : { pos: blockPos, node };
}

export function blockElement(view: EditorView, pos: number): HTMLElement | null {
  const element = view.nodeDOM(pos) as HTMLElement | null;
  if (!element?.getBoundingClientRect) return null;
  const drawnInstead = element.previousElementSibling as HTMLElement | null;
  const isDrawnAsWidget = element.offsetHeight === 0 && drawnInstead?.classList.contains("ProseMirror-widget");
  return isDrawnAsWidget ? drawnInstead : element;
}

export function blockAtPoint(view: EditorView, x: number, y: number): HoveredBlock | null {
  const box = view.dom.getBoundingClientRect();
  const found = view.posAtCoords({ left: Math.min(Math.max(x, box.left + 2), box.right - 2), top: y });
  if (!found) return null;
  const { doc } = view.state;
  const inside = found.inside >= 0 ? doc.nodeAt(found.inside) : null;
  const isPreciseHit = inside !== null && (inside.isAtom || inside.isTextblock || inside.type.name === "columns");
  return blockAt(doc, isPreciseHit ? found.inside : found.pos);
}
