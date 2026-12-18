import type { Editor } from "@tiptap/react";

export function headingElement(editor: Editor, position: number): HTMLElement | null {
  if (editor.isDestroyed) return null;
  const node = editor.view.nodeDOM(position);
  return node instanceof HTMLElement ? node : null;
}

export function scrollToHeading(editor: Editor, position: number) {
  headingElement(editor, position)?.scrollIntoView({ block: "start", behavior: "smooth" });
}
