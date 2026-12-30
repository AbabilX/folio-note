import type { JSONContent } from "@tiptap/core";
import { parseLayout, type PageLayout } from "../../features/page-menu/model/page-layout";
import type { Attachment } from "../../lib/types";
import { cleanDocument } from "./clean-document";

const LONGEST_TITLE = 10_000;
const LONGEST_ICON = 100;

export interface SharedNote {
  title: string;
  icon: string;
  layout: PageLayout;
  doc: JSONContent;
  attachments: Map<string, Attachment>;
}

const isShortText = (value: unknown, longest: number): value is string => typeof value === "string" && value.length <= longest;
export const isTitle = (value: unknown) => isShortText(value, LONGEST_TITLE);
export const isIcon = (value: unknown) => isShortText(value, LONGEST_ICON);

/** A page of a note or of a folder, or null when it cannot be drawn. `items`: see cleanDocument. */
export function readPage(title: unknown, page: unknown, attachments: Map<string, Attachment>, items = 0): SharedNote | null {
  const { icon, layout, doc } = (page ?? {}) as Record<string, unknown>;
  if (!isTitle(title) || !isIcon(icon)) return null;
  const cleaned = cleanDocument(doc, attachments, items);
  if (!cleaned) return null;
  return { title: title as string, icon: icon as string, layout: parseLayout(JSON.stringify(layout) ?? ""), doc: cleaned, attachments };
}
