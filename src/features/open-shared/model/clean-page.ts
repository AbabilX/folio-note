import { getSchema } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import type { JSONContent } from "@tiptap/react";
import { cleanDocument } from "../../../web-viewer/note/clean-document";
import { buildExtensions } from "../../editor/editor-extensions";
import { parseLayout, serializeLayout } from "../../page-menu/model/page-layout";
import type { PageToSave, SharedPage } from "./open-api";

export const LONGEST_ICON = 100;

function fitsEditor(doc: JSONContent): boolean {
  try {
    Node.fromJSON(getSchema(buildExtensions(() => undefined)), doc).check();
    return true;
  } catch {
    return false;
  }
}

/**
 * A stranger's page with only what the editor knows, or null when it is not a
 * sound page. Links to notes and databases become plain text: here those ids
 * would name the reader's own pages. In a folder of `items` items, links
 * between them stay.
 */
export function cleanPage(page: SharedPage, items = 0): PageToSave | null {
  const doc = cleanDocument(page.doc, new Map(), items);
  if (!doc || !fitsEditor(doc)) return null;
  const icon = page.icon.length <= LONGEST_ICON ? page.icon : "";
  const layout = JSON.parse(serializeLayout(parseLayout(JSON.stringify(page.layout) ?? "")));
  return { icon, layout, doc };
}
