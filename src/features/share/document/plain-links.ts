import type { JSONContent } from "@tiptap/react";
import { itemLink } from "../../../web-viewer/links/item-link";
import { safeLink } from "../../../web-viewer/links/safe-link";
import { pageIdFromLink } from "../../page-menu/model/page-link";

type Mark = NonNullable<JSONContent["marks"]>[number];

/** The mark as it may go out, or null when the link must become plain text. */
function sharedMark(mark: Mark, items: Map<number, number>): Mark | null {
  if (mark.type !== "link") return mark;
  const href = mark.attrs?.href;
  const pageId = typeof href === "string" ? pageIdFromLink(href) : null;
  const index = pageId === null ? undefined : items.get(pageId);
  if (index !== undefined) return { type: "link", attrs: { href: itemLink(index) } };
  return safeLink(href) === null ? null : mark;
}

/**
 * Links to other notes, files and places of this computer become plain text. Web, mail and phone links stay,
 * and in a shared folder the links to its other items (`items`: node id to index).
 */
export function withPlainLinks(block: JSONContent, items: Map<number, number> = new Map()): JSONContent {
  const copy = { ...block };
  if (block.marks) {
    copy.marks = block.marks.map((mark) => sharedMark(mark, items)).filter((mark) => mark !== null);
    if (copy.marks.length === 0) delete copy.marks;
  }
  if (block.content) copy.content = block.content.map((child) => withPlainLinks(child, items));
  return copy;
}
