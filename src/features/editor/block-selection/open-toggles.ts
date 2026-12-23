import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorView } from "@tiptap/pm/view";

type ToggleView = Pick<EditorView, "state" | "nodeDOM">;

function toggleElement(view: ToggleView, pos: number): HTMLElement | null {
  const element = view.nodeDOM(pos) as HTMLElement | null;
  return element?.classList?.contains("toggle-block") ? element : null;
}

export function isClosedToggle(view: ToggleView, pos: number): boolean {
  const element = toggleElement(view, pos);
  return element !== null && !element.hasAttribute("data-open");
}

function eachToggle(view: ToggleView, visit: (node: ProseMirrorNode, pos: number) => void) {
  view.state.doc.descendants((node, pos) => {
    if (node.type.name === "details") visit(node, pos);
    return !node.isTextblock;
  });
}

export function openToggles(view: ToggleView): Set<ProseMirrorNode> {
  const open = new Set<ProseMirrorNode>();
  eachToggle(view, (node, pos) => {
    if (toggleElement(view, pos) && !isClosedToggle(view, pos)) open.add(node);
  });
  return open;
}

export function reopenToggles(view: ToggleView, open: Set<ProseMirrorNode>) {
  eachToggle(view, (node, pos) => {
    if (open.has(node) && isClosedToggle(view, pos)) toggleElement(view, pos)?.querySelector<HTMLButtonElement>(".toggle-button")?.click();
  });
}
