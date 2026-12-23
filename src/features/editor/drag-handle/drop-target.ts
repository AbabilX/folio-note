import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { BlockRange } from "../block-selection/block-range";
import { loadOf, nearestPlace } from "../block-selection/place-blocks";
import { posBeside } from "../block-selection/relocate-blocks";

export type DropSide = "before" | "after";

export function dropSide(box: { top: number; bottom: number }, pointerY: number): DropSide {
  return pointerY < (box.top + box.bottom) / 2 ? "before" : "after";
}

export function dropTarget(doc: ProseMirrorNode, dragged: BlockRange, overBlock: number, side: DropSide): number | null {
  const isInsideDragged = (pos: number) => pos >= dragged.from && pos <= dragged.to;
  const wanted = posBeside(doc, overBlock, side);
  if (isInsideDragged(wanted)) return null;
  const target = nearestPlace(doc, wanted, loadOf(dragged), side);
  return target === null || isInsideDragged(target) ? null : target;
}
