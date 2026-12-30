import type { JSONContent } from "@tiptap/react";
import { databases } from "../../../lib/api-databases";
import { notes } from "../../../lib/api-notes";
import type { TreeNode } from "../../../lib/types";
import { cleanDocument } from "../../../web-viewer/note/clean-document";
import { localDate } from "../../daily-note/model/local-clock";
import { useDatabaseIdsStore } from "../../database/store";
import { parsePageContent } from "../../editor/content/parse-page-content";
import { flushPendingSaves } from "../../editor/hooks/pending-saves";
import type { PageCover } from "../../editor/page-cover/model/cover";
import { databaseTable } from "../../export/database/database-table";
import { readDatabase, withDatabaseTable } from "../../export/database/page-for-export";
import { databaseIdsIn } from "../../export/readable/readable-page";
import { parseLayout, type PageFont } from "../../page-menu/model/page-layout";
import { withDatabaseTables } from "./database-tables";
import { withPlainLinks } from "./plain-links";

/** The page of FOLIO_SHARE.md, section 4. Rust adds the files and packs it. */
export interface SharePage {
  icon: string;
  layout: { font: PageFont; small: boolean; full: boolean; cover: PageCover | null };
  doc: JSONContent;
}

const EMPTY_PAGE: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

/** The web page would refuse it: far too many parts, or a word without an end. */
export const NOT_SHOWABLE = "not_showable";

async function withOwnTable(page: JSONContent, pageId: number): Promise<JSONContent> {
  if (!useDatabaseIdsStore.getState().ids.has(pageId)) return page;
  const table = databaseTable(await databases.get(pageId), localDate(new Date()), { forPaper: true });
  return withDatabaseTable(page, table);
}

async function shareDocument(content: string, pageId: number, items: Map<number, number>): Promise<JSONContent> {
  const page = await withOwnTable(parsePageContent(content) ?? EMPTY_PAGE, pageId);
  const found = await Promise.all(databaseIdsIn(page).map(readDatabase));
  return withPlainLinks(withDatabaseTables(page, new Map(found.flat())), items);
}

/** The newest stored text of a page, ready for people who have no Folio Note. `items` is given for a page of a shared folder. */
export async function sharePage(node: TreeNode, items: Map<number, number> = new Map()): Promise<SharePage> {
  await flushPendingSaves();
  const stored = await notes.getPage(node.id);
  const doc = await shareDocument(stored.content, node.id, items);
  if (!cleanDocument(doc, new Map(), items.size)) throw NOT_SHOWABLE;
  const { font, small, full, cover } = parseLayout(node.layout);
  return { icon: node.icon, layout: { font, small, full, cover: cover ?? null }, doc };
}
