import type { NodeViewRendererProps } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { TEXT_SUGGESTIONS_OFF } from "../text-suggestions/no-text-suggestions";
import { closesMathEditor } from "./math-keys";
import { renderLatex } from "./render-latex";

function makeSourceField(display: boolean, latex: string): HTMLInputElement | HTMLTextAreaElement {
  const field = document.createElement(display ? "textarea" : "input");
  field.className = "math-source";
  field.value = latex;
  field.spellcheck = false;
  for (const [name, value] of Object.entries(TEXT_SUGGESTIONS_OFF)) field.setAttribute(name, value);
  field.placeholder = "LaTeX, for example x^2 + y^2";
  if (field instanceof HTMLTextAreaElement) field.rows = Math.max(2, latex.split("\n").length);
  return field;
}

export function mathView(display: boolean) {
  return ({ node, editor, getPos }: NodeViewRendererProps) => {
    const dom = document.createElement(display ? "div" : "span");
    dom.className = display ? "math-node math-block" : "math-node math-inline";
    const rendered = document.createElement(display ? "div" : "span");
    dom.append(rendered);
    let current: ProseMirrorNode = node;
    let field: HTMLInputElement | HTMLTextAreaElement | null = null;

    const draw = () => renderLatex(rendered, String(current.attrs.latex ?? ""), display);

    const save = (latex: string) => {
      const position = typeof getPos === "function" ? getPos() : undefined;
      if (typeof position !== "number") return;
      const chain = editor.chain().focus();
      if (latex.trim()) chain.command(({ tr }) => !!tr.setNodeMarkup(position, undefined, { latex })).run();
      else chain.deleteRange({ from: position, to: position + current.nodeSize }).run();
    };

    const close = () => {
      if (!field) return;
      const closing = field;
      field = null;
      closing.remove();
      const latex = closing.value;
      dom.classList.remove("is-editing");
      if (latex !== current.attrs.latex || !latex.trim()) save(latex);
      else draw();
    };

    const open = () => {
      if (field || !editor.isEditable) return;
      field = makeSourceField(display, String(current.attrs.latex ?? ""));
      dom.classList.add("is-editing");
      dom.append(field);
      field.addEventListener("input", () => field && renderLatex(rendered, field.value, display));
      field.addEventListener("blur", () => close());
      field.addEventListener("keydown", (event: Event) => {
        if (!(event instanceof KeyboardEvent)) return;
        if (!closesMathEditor(event, display)) return;
        event.preventDefault();
        close();
      });
      field.focus();
    };

    dom.addEventListener("click", open);
    draw();
    if (!String(node.attrs.latex ?? "").trim()) window.setTimeout(open, 0);

    return {
      dom,
      update(next: ProseMirrorNode) {
        if (next.type !== current.type) return false;
        current = next;
        if (!field) draw();
        return true;
      },
      stopEvent: (event: Event) => field !== null && field.contains(event.target as globalThis.Node),
      ignoreMutation: () => true,
      selectNode: () => dom.classList.add("is-selected"),
      deselectNode: () => dom.classList.remove("is-selected"),
    };
  };
}
