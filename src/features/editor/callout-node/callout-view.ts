import type { NodeViewRendererProps } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { ViewMutationRecord } from "@tiptap/pm/view";
import { lookOf } from "./callout-looks";
import { openCalloutMenu } from "./change-callout";

export function calloutView({ node, editor, getPos }: NodeViewRendererProps) {
  const dom = document.createElement("div");
  dom.className = "callout";
  dom.setAttribute("data-callout", "");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "callout-icon";
  button.contentEditable = "false";
  const contentDOM = document.createElement("div");
  contentDOM.className = "callout-text";
  dom.append(button, contentDOM);
  let current = node;

  const draw = () => {
    const look = lookOf(current.attrs.icon);
    dom.setAttribute("data-look", look.tone);
    button.textContent = look.icon;
    button.setAttribute("aria-label", `${look.name} callout, change look`);
  };
  draw();

  button.addEventListener("mousedown", (event) => event.preventDefault());
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const position = typeof getPos === "function" ? getPos() : undefined;
    if (typeof position === "number") openCalloutMenu(editor.view, position, button);
  });

  return {
    dom,
    contentDOM,
    update(next: ProseMirrorNode) {
      if (next.type !== current.type) return false;
      current = next;
      draw();
      return true;
    },
    stopEvent: (event: Event) => event.target instanceof globalThis.Node && button.contains(event.target),
    ignoreMutation(mutation: ViewMutationRecord) {
      if (mutation.type === "selection") return false;
      if (mutation.target === contentDOM) return mutation.type === "attributes";
      return !contentDOM.contains(mutation.target);
    },
  };
}
