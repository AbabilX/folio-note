import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorView } from "@tiptap/pm/view";
import { applyBlockChange, focusPage } from "../block-selection/apply-block-change";
import type { BlockRange } from "../block-selection/block-range";
import { htmlOfBlocks, markdownOfBlocks } from "../block-selection/copy-blocks";
import { relocateWithSelection } from "../block-selection/move-blocks";
import { dropSide, dropTarget, type DropSide } from "./drop-target";
import { blockAtPoint, blockElement } from "./hovered-block";

const LINE_THICKNESS = 3;

export class DragSession {
  private line = document.createElement("div");
  private dragged: { doc: ProseMirrorNode; range: BlockRange } | null = null;

  constructor(private view: EditorView, private editor: Editor) {
    this.line.className = "block-drop-line";
  }

  start(event: DragEvent, range: BlockRange, picture: HTMLElement | null) {
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = "copyMove";
    event.dataTransfer.setData("text/html", htmlOfBlocks(this.view, range));
    event.dataTransfer.setData("text/plain", markdownOfBlocks(this.editor, range));
    if (picture) event.dataTransfer.setDragImage(picture, 0, 0);
    this.dragged = { doc: this.view.state.doc, range };
  }

  end = () => {
    this.dragged = null;
    this.line.remove();
  };

  over = (event: DragEvent) => {
    if (!this.takeOver(event)) return;
    const place = this.placeUnder(event);
    if (event.dataTransfer) event.dataTransfer.dropEffect = place ? "move" : "none";
    if (place) this.drawLine(place.target, place.side);
    else this.line.remove();
  };

  drop = (event: DragEvent) => {
    if (!this.takeOver(event)) return;
    const place = this.placeUnder(event);
    const range = this.dragged?.range;
    this.end();
    if (!place || !range) return;
    applyBlockChange(this.view, relocateWithSelection(this.view.state, range, place.target));
    focusPage(this.view);
  };

  private takeOver(event: DragEvent): boolean {
    if (!this.dragged || !this.view.editable) return false;
    event.preventDefault();
    event.stopPropagation();
    return true;
  }

  private placeUnder(event: DragEvent): { target: number; side: DropSide } | null {
    const { doc } = this.view.state;
    if (!this.dragged || this.dragged.doc !== doc) return null;
    const over = blockAtPoint(this.view, event.clientX, event.clientY);
    const element = over && blockElement(this.view, over.pos);
    if (!over || !element) return null;
    const side = dropSide(element.getBoundingClientRect(), event.clientY);
    const target = dropTarget(doc, this.dragged.range, over.pos, side);
    return target === null ? null : { target, side };
  }

  private drawLine(target: number, side: DropSide) {
    const host = this.view.dom.parentElement;
    const { nodeBefore } = this.view.state.doc.resolve(target);
    const element = blockElement(this.view, side === "before" ? target : target - (nodeBefore?.nodeSize ?? 0));
    if (!host || !element) return this.line.remove();
    const box = element.getBoundingClientRect();
    const hostBox = host.getBoundingClientRect();
    const edge = side === "before" ? box.top - LINE_THICKNESS : box.bottom;
    this.line.style.top = `${edge - hostBox.top}px`;
    this.line.style.left = `${box.left - hostBox.left}px`;
    this.line.style.width = `${box.width}px`;
    if (this.line.parentElement !== host) host.append(this.line);
  }
}
