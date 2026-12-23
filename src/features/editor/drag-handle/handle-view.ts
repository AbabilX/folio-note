import type { Editor } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { focusPage, pickBlocks } from "../block-selection/apply-block-change";
import { blockRange } from "../block-selection/block-range";
import { currentPick, pickedRange } from "../block-selection/block-selection-plugin";
import { isMarginElement } from "../click-to-type/margin-click";
import { addLineWithSlashMenu } from "./add-line";
import { requestBlockMenu } from "./block-menu-request";
import { DragSession } from "./drag-session";
import { createHandleElements } from "./handle-elements";
import { placeHandle } from "./handle-place";
import { blockAtPoint, blockElement } from "./hovered-block";

const REACH_ABOVE_AND_BELOW = 12;

export class HandleView {
  private elements = createHandleElements();
  private session: DragSession;
  private hovered: number | null = null;
  private page: HTMLElement | null = null;

  constructor(private view: EditorView, editor: Editor) {
    this.session = new DragSession(view, editor);
    this.elements.plus.addEventListener("click", this.addBlock);
    this.elements.grip.addEventListener("click", this.openMenu);
    this.elements.grip.addEventListener("dragstart", this.startDrag);
    this.elements.grip.addEventListener("dragend", this.endDrag);
    view.dom.addEventListener("mousemove", this.attach);
  }

  private attach = () => {
    const page = this.view.dom.closest<HTMLElement>(".page-editor");
    const host = this.view.dom.parentElement;
    if (!page || !host) return;
    if (this.elements.root.parentElement !== host) host.append(this.elements.root);
    if (page === this.page) return;
    this.detach();
    this.page = page;
    page.addEventListener("mousemove", this.follow);
    page.addEventListener("mouseleave", this.hide);
    page.addEventListener("dragover", this.session.over, true);
    page.addEventListener("drop", this.session.drop, true);
  };

  private detach() {
    this.page?.removeEventListener("mousemove", this.follow);
    this.page?.removeEventListener("mouseleave", this.hide);
    this.page?.removeEventListener("dragover", this.session.over, true);
    this.page?.removeEventListener("drop", this.session.drop, true);
  }

  private follow = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    if (this.elements.root.contains(target)) return;
    const isOverText = this.view.dom.contains(target);
    if (!isOverText && !isMarginElement(target.classList)) return this.hide();
    const block = blockAtPoint(this.view, event.clientX, event.clientY);
    const element = block && blockElement(this.view, block.pos);
    if (!block || !element || !this.isBeside(element, event.clientY)) return this.hide();
    this.show(block.pos, element);
  };

  private isBeside(element: HTMLElement, y: number): boolean {
    const box = element.getBoundingClientRect();
    return y >= box.top - REACH_ABOVE_AND_BELOW && y <= box.bottom + REACH_ABOVE_AND_BELOW;
  }

  private show(pos: number, element: HTMLElement) {
    const { root, grip } = this.elements;
    const host = root.parentElement;
    if (!host || !this.page) return;
    this.hovered = pos;
    grip.draggable = this.view.editable;
    placeHandle(root, host, this.page, element);
    if (!this.view.editable) root.classList.remove("has-plus");
    root.dataset.visible = "true";
  }

  private hide = () => {
    delete this.elements.root.dataset.visible;
  };

  private addBlock = (event: MouseEvent) => {
    if (this.hovered === null) return;
    addLineWithSlashMenu(this.view, this.hovered, event.altKey ? "before" : "after");
    this.hide();
  };

  private isPicked(pos: number): boolean {
    const range = pickedRange(this.view.state);
    return range !== null && pos >= range.from && pos < range.to;
  }

  private openMenu = (event: MouseEvent) => {
    const pos = this.hovered;
    if (pos === null) return;
    if (event.shiftKey) pickBlocks(this.view, { anchor: currentPick(this.view.state)?.anchor ?? pos, head: pos });
    else if (!this.isPicked(pos)) pickBlocks(this.view, { anchor: pos, head: pos });
    focusPage(this.view);
    if (!event.shiftKey) requestBlockMenu(this.view.dom, this.elements.grip);
  };

  private startDrag = (event: DragEvent) => {
    const pos = this.hovered;
    if (pos === null || !this.view.editable) return event.preventDefault();
    const range = this.isPicked(pos) ? pickedRange(this.view.state) : blockRange(this.view.state.doc, { anchor: pos, head: pos });
    if (!range) return event.preventDefault();
    this.session.start(event, range, blockElement(this.view, pos));
  };

  private endDrag = () => {
    this.session.end();
    this.hide();
  };

  update(view: EditorView, before: EditorState) {
    if (view.state.doc !== before.doc) this.hide();
  }

  destroy() {
    this.view.dom.removeEventListener("mousemove", this.attach);
    this.detach();
    this.session.end();
    this.elements.root.remove();
  }
}
