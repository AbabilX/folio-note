import type { Editor } from "@tiptap/react";

type EditorElement = Element & { editor?: Editor };

export function mainPageEditor(): Editor | undefined {
  const bodies = [...document.querySelectorAll<EditorElement>(".page-editor .page-body > .ProseMirror")];
  return bodies.find((body) => !body.closest(".sv-side") && body.getClientRects().length > 0)?.editor;
}
