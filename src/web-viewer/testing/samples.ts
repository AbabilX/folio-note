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

export const FILE_URL = "https://assetsbox.ababilx.com/docs/ticket.pdf";

export function samplePageItem(title = "Plan", doc: unknown = { type: "doc", content: [{ type: "paragraph" }] }) {
  return { kind: "page", title, page: { icon: "", layout: {}, doc } };
}

export function sampleFileItem(file = "f1", title = "ticket.pdf") {
  return { kind: "file", title, icon: "", file };
}

export function sampleFolder(items: unknown[] = [samplePageItem(), sampleFileItem()], changes: Record<string, unknown> = {}) {
  return {
    v: 1, kind: "folio", format: 2, live: false, title: "Trip", files: [],
    folder: { icon: "", items },
    attachments: { f1: { url: FILE_URL, name: "ticket.pdf", mime: "application/pdf", size: 10, kind: "pdf" } },
    ...changes,
  };
}
