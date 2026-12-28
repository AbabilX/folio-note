import { getSchema } from "@tiptap/core";
import { buildExtensions } from "../../features/editor/editor-extensions";

export const editorSchema = getSchema(buildExtensions(() => {}));

export function textWithLink(href: unknown, more: Record<string, unknown> = {}) {
  const text = { type: "text", text: "link", marks: [{ type: "link", attrs: { href, ...more } }] };
  return { type: "doc", content: [{ type: "paragraph", content: [text] }] };
}

export function sampleNote(changes: Record<string, unknown> = {}) {
  return {
    v: 1, kind: "folio", format: 1, live: false, title: "Trip plan", files: [],
    page: { icon: "🌿", layout: { font: "serif", small: false, full: false, cover: null }, doc: { type: "doc", content: [{ type: "paragraph" }] } },
    attachments: {},
    ...changes,
  };
}
