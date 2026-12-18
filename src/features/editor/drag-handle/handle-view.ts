import { DragDropVerticalIcon } from "@hugeicons/core-free-icons";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { iconSvg } from "../link-card/link-card-icon";
import { blockAt, type HoveredBlock } from "./hovered-block";

export const BLOCK_MENU_EVENT = "folio-block-menu";

export interface BlockMenuRequest {
  pos: number;
  rect: DOMRect;
}

const HANDLE_SIZE = 24;
const HANDLE_GAP = 4;
const FIRST_LINE_HEIGHT = 27;

export class HandleView {
  private handle = document.createElement("button");
  private hovered: HoveredBlock | null = null;
  private attachedTo: HTMLElement | null = null;

  constructor(private view: EditorView, private editor: Editor) {
    this.handle.type = "button";
    this.handle.className = "block-handle";
    this.handle.draggable = true;
    this.handle.title = "Drag to move, click for options";
    this.handle.setAttribute("aria-label", "Block options");
    this.handle.append(iconSvg(DragDropVerticalIcon, 16));
    this.handle.addEventListener("mousedown", (event) => event.stopPropagation());
    this.handle.addEventListener("click", this.openMenu);
    this.handle.addEventListener("dragstart", this.startDrag);
    this.handle.addEventListener("dragend", this.hide);
    this.handle.addEventListener("mouseleave", this.hideUnlessOnEditor);
    view.dom.addEventListener("mousemove", this.follow);
    view.dom.addEventListener("mouseleave", this.hideUnlessOnHandle);
  }

  private attach() {
    const host = this.host();
    if (host && host !== this.attachedTo) {
      host.append(this.handle);
      this.attachedTo = host;
    }
  }

  private host(): HTMLElement | null {
    return this.view.dom.parentElement;
  }

  private follow = (event: MouseEvent) => {
    if (!this.editor.isEditable || event.target === this.handle || this.handle.contains(event.target as Node)) return;
    this.attach();
    const box = this.view.dom.getBoundingClientRect();
    const left = Math.min(Math.max(event.clientX, box.left + 2), box.right - 2);
    const found = this.view.posAtCoords({ left, top: event.clientY });
    const block = found ? blockAt(this.view.state.doc, found.inside >= 0 ? found.inside : found.pos) : null;
    const element = block ? (this.view.nodeDOM(block.pos) as HTMLElement | null) : null;
    if (!block || !element?.getBoundingClientRect) return this.hide();
    this.hovered = block;
    this.place(element);
  };

  private place(element: HTMLElement) {
    const host = this.host();
    if (!host) return;
    const hostBox = host.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    const lineHeight = Math.min(box.height, FIRST_LINE_HEIGHT);
    this.handle.style.top = `${box.top - hostBox.top + (lineHeight - HANDLE_SIZE) / 2}px`;
    this.handle.style.left = `${box.left - hostBox.left - HANDLE_SIZE - HANDLE_GAP}px`;
    this.handle.dataset.visible = "true";
  }

  private hide = () => {
    delete this.handle.dataset.visible;
  };

  private hideUnlessOnHandle = (event: MouseEvent) => {
    if (event.relatedTarget !== this.handle && !this.handle.contains(event.relatedTarget as Node)) this.hide();
  };

  private hideUnlessOnEditor = (event: MouseEvent) => {
    if (!this.view.dom.contains(event.relatedTarget as Node)) this.hide();
  };

  private startDrag = (event: DragEvent) => {
    const block = this.hovered;
    if (!block || !event.dataTransfer) return;
    const { state } = this.view;
    this.view.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, block.pos)));
    const slice = this.view.state.selection.content();
    event.dataTransfer.effectAllowed = "copyMove";
    event.dataTransfer.setData("text/plain", block.node.textContent);
    const element = this.view.nodeDOM(block.pos);
    if (element instanceof HTMLElement) event.dataTransfer.setDragImage(element, 0, 0);
    this.view.dragging = { slice, move: true } as EditorView["dragging"];
  };

  private openMenu = () => {
    if (!this.hovered) return;
    const detail: BlockMenuRequest = { pos: this.hovered.pos, rect: this.handle.getBoundingClientRect() };
    this.view.dom.dispatchEvent(new CustomEvent(BLOCK_MENU_EVENT, { detail }));
  };

  destroy() {
    this.view.dom.removeEventListener("mousemove", this.follow);
    this.view.dom.removeEventListener("mouseleave", this.hideUnlessOnHandle);
    this.handle.remove();
  }
}
