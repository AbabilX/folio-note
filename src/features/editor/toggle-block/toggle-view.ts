import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { NodeViewRendererProps } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import type { ViewMutationRecord } from "@tiptap/pm/view";
import { iconSvg } from "../link-card/link-card-icon";

function startsEmpty(node: ProseMirrorNode): boolean {
  return node.childCount === 2 && node.child(1).content.size === 0 && node.child(0).content.size === 0;
}

function isSelectionInsideBody(selectionFrom: number, position: number, node: ProseMirrorNode): boolean {
  const bodyStart = position + 1 + node.child(0).nodeSize;
  return selectionFrom >= bodyStart && selectionFrom < position + node.nodeSize;
}

export function toggleView({ node, editor, getPos }: NodeViewRendererProps) {
  const dom = document.createElement("div");
  dom.className = "toggle-block";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "toggle-button";
  button.contentEditable = "false";
  button.setAttribute("aria-label", "Open or close");
  button.append(iconSvg(ArrowRight01Icon, 16));
  const contentDOM = document.createElement("div");
  contentDOM.className = "toggle-content";
  dom.append(button, contentDOM);
  let current = node;

  const setOpen = (open: boolean) => {
    dom.toggleAttribute("data-open", open);
    button.setAttribute("aria-expanded", String(open));
  };
  setOpen(startsEmpty(node));

  const moveCursorToSummaryIfInsideBody = () => {
    if (!editor.isEditable) return;
    const position = typeof getPos === "function" ? getPos() : undefined;
    if (typeof position !== "number") return;
    if (!isSelectionInsideBody(editor.state.selection.from, position, current)) return;
    // Place the caret at the end of the summary so collapsing never traps it in display:none DOM.
    const summaryEnd = position + 1 + current.child(0).nodeSize - 1;
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, summaryEnd)));
  };

  button.addEventListener("mousedown", (event) => event.preventDefault());
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const nextOpen = !dom.hasAttribute("data-open");
    if (!nextOpen) moveCursorToSummaryIfInsideBody();
    setOpen(nextOpen);
  });

  const openWhenCursorInside = () => {
    const position = typeof getPos === "function" ? getPos() : undefined;
    if (typeof position !== "number" || dom.hasAttribute("data-open")) return;
    if (isSelectionInsideBody(editor.state.selection.from, position, current)) setOpen(true);
  };
  editor.on("selectionUpdate", openWhenCursorInside);

  return {
    dom,
    contentDOM,
    update(next: ProseMirrorNode) {
      if (next.type !== current.type) return false;
      current = next;
      return true;
    },
    stopEvent: (event: Event) => event.target instanceof globalThis.Node && button.contains(event.target),
    ignoreMutation(mutation: ViewMutationRecord) {
      if (mutation.type === "selection") return false;
      // Ignore DOM/attribute changes on chrome outside contentDOM (e.g., data-open and aria-expanded)
      // so ProseMirror does not recreate the NodeView and reset its open state.
      if (mutation.target === contentDOM) return mutation.type === "attributes";
      return !contentDOM.contains(mutation.target);
    },
    destroy: () => editor.off("selectionUpdate", openWhenCursorInside),
  };
}
