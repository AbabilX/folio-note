import type { Editor, JSONContent } from "@tiptap/react";
import { databases } from "../../../lib/api-databases";
import { localDate } from "../../daily-note/model/local-clock";
import { useDatabaseIdsStore, useDatabaseStore } from "../../database/store";
import { databaseIdsIn, readablePage, type ReadableDatabase } from "../readable/readable-page";
import { databaseTable } from "./database-table";

const isBlank = (block: JSONContent) => block.type === "paragraph" && !block.content?.length;

export function withDatabaseTable(page: JSONContent, table: JSONContent): JSONContent {
  const description = page.content ?? [];
  return { ...page, content: description.every(isBlank) ? [table] : [...description, table] };
}

export async function readDatabase(id: number): Promise<[number, ReadableDatabase][]> {
  try {
    const snapshot = useDatabaseStore.getState().databases[id]?.snapshot ?? (await databases.get(id));
    if (snapshot.node.trashed_at !== null) return [];
    return [[id, { title: snapshot.node.title || "Untitled", table: databaseTable(snapshot, localDate(new Date()), { forPaper: true }) }]];
  } catch {
    return [];
  }
}

export async function pageForExport(editor: Editor, pageId?: number, forPaper = false): Promise<JSONContent> {
  const page = editor.getJSON();
  if (pageId === undefined || !useDatabaseIdsStore.getState().ids.has(pageId)) return page;
  const snapshot = useDatabaseStore.getState().databases[pageId]?.snapshot ?? (await databases.get(pageId));
  return withDatabaseTable(page, databaseTable(snapshot, localDate(new Date()), { forPaper }));
}

export async function documentForExport(editor: Editor, pageId?: number): Promise<JSONContent> {
  const page = await pageForExport(editor, pageId, true);
  const found = await Promise.all(databaseIdsIn(page).map(readDatabase));
  return readablePage(page, new Map(found.flat()));
}
