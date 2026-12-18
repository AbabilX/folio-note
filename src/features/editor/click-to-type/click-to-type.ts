import { Extension, type Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { isTocMarkerText } from "../toc-block/toc-marker";
import { decideClick, type ClickDecision, type MeasuredBlock } from "./click-decision";
import { blockStarts, clickTransaction } from "./click-transaction";

interface ReactMouseLike {
  button: number;
  clientY: number;
  target: EventTarget | null;
  currentTarget: EventTarget | null;
  preventDefault: () => void;
}

const TEXT_BLOCKS = new Set(["paragraph", "heading", "bulletList", "orderedList", "taskList", "blockquote"]);

function isEmptyParagraph(node: ProseMirrorNode) {
  return node.type.name === "paragraph" && node.content.size === 0;
}

function blockKind(node: ProseMirrorNode): MeasuredBlock["kind"] {
  if (!TEXT_BLOCKS.has(node.type.name)) return "solid";
  return node.type.name === "paragraph" && isTocMarkerText(node.textContent) ? "solid" : "text";
}

function measureBlocks(view: EditorView, starts: number[]): MeasuredBlock[] | null {
  const blocks: MeasuredBlock[] = [];
  for (const [index, start] of starts.entries()) {
    const element = view.nodeDOM(start);
    if (!(element instanceof HTMLElement)) return null;
    const box = element.getBoundingClientRect();
    const node = view.state.doc.child(index);
    blocks.push({ kind: blockKind(node), top: box.top, bottom: box.bottom, emptyParagraph: isEmptyParagraph(node) });
  }
  return blocks;
}

function applyDecision(view: EditorView, decision: ClickDecision) {
  const tr = clickTransaction(view.state, decision);
  if (!tr) return;
  view.dispatch(tr);
  view.focus();
}

export function typeWhereClicked(view: EditorView, clientY: number): boolean {
  const starts = blockStarts(view.state.doc);
  const blocks = measureBlocks(view, starts);
  if (!blocks) return false;
  const decision = decideClick({ blocks, clickY: clientY, locked: !view.editable });
  applyDecision(view, decision);
  return decision.action !== "none";
}

function isPageMargin(target: EventTarget | null, column: EventTarget | null) {
  return target === column || (target instanceof HTMLElement && target.classList.contains("page-body"));
}

export function typeBelowEditor(editor: Editor, event: ReactMouseLike) {
  if (event.button !== 0 || !editor.isEditable || !isPageMargin(event.target, event.currentTarget)) return;
  if (event.clientY <= editor.view.dom.getBoundingClientRect().bottom) return;
  if (typeWhereClicked(editor.view, event.clientY)) event.preventDefault();
}

export const ClickToType = Extension.create({
  name: "clickToType",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("clickToType"),
        props: {
          handleDOMEvents: {
            mousedown(view, event) {
              if (event.button !== 0 || event.target !== view.dom) return false;
              if (!typeWhereClicked(view, event.clientY)) return false;
              event.preventDefault();
              return true;
            },
          },
        },
      }),
    ];
  },
});
