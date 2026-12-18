import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { NodeViewRendererProps } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { iconSvg } from "../link-card/link-card-icon";

function startsEmpty(node: ProseMirrorNode): boolean {
  return node.childCount === 2 && node.child(1).content.size === 0 && node.child(0).content.size === 0;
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

  button.addEventListener("mousedown", (event) => event.preventDefault());
  button.addEventListener("click", () => setOpen(!dom.hasAttribute("data-open")));

  const openWhenCursorInside = () => {
    const position = typeof getPos === "function" ? getPos() : undefined;
    if (typeof position !== "number" || dom.hasAttribute("data-open")) return;
    const { from } = editor.state.selection;
    const bodyStart = position + 1 + current.child(0).nodeSize;
    if (from > bodyStart && from < position + current.nodeSize) setOpen(true);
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
    ignoreMutation: (mutation: { type: string; target: globalThis.Node }) =>
      mutation.type === "attributes" && mutation.target === dom,
    destroy: () => editor.off("selectionUpdate", openWhenCursorInside),
  };
}
