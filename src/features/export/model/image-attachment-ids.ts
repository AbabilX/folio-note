import type { JSONContent } from "@tiptap/react";

function isImageAttachment(node: JSONContent): boolean {
  return node.type === "attachment" && node.attrs?.kind === "image" && typeof node.attrs?.id === "string";
}

function collectIds(node: JSONContent, found: Set<string>) {
  if (isImageAttachment(node)) found.add(node.attrs?.id);
  (node.content ?? []).forEach((child) => collectIds(child, found));
}

export function imageAttachmentIds(page: JSONContent): string[] {
  const found = new Set<string>();
  collectIds(page, found);
  return [...found];
}
