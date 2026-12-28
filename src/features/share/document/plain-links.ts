import type { JSONContent } from "@tiptap/react";
import { safeLink } from "../../../web-viewer/links/safe-link";

type Mark = NonNullable<JSONContent["marks"]>[number];

const staysLink = (mark: Mark) => mark.type !== "link" || safeLink(mark.attrs?.href) !== null;

/** Links to other notes, files and places of this computer become plain text. Web, mail and phone links stay. */
export function withPlainLinks(block: JSONContent): JSONContent {
  const copy = { ...block };
  if (block.marks) {
    copy.marks = block.marks.filter(staysLink);
    if (copy.marks.length === 0) delete copy.marks;
  }
  if (block.content) copy.content = block.content.map(withPlainLinks);
  return copy;
}
