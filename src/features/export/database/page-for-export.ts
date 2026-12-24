import type { Editor, JSONContent } from "@tiptap/react";
import { databases } from "../../../lib/api-databases";
import { localDate } from "../../daily-note/model/local-clock";
import { useDatabaseIdsStore, useDatabaseStore } from "../../database/store";
import { databaseTable } from "./database-table";

const isBlank = (block: JSONContent) => block.type === "paragraph" && !block.content?.length;

export function withDatabaseTable(page: JSONContent, table: JSONContent): JSONContent {
  const description = page.content ?? [];
  return { ...page, content: description.every(isBlank) ? [table] : [...description, table] };
}

export async function pageForExport(editor: Editor, pageId?: number): Promise<JSONContent> {
  const page = editor.getJSON();
  if (pageId === undefined || !useDatabaseIdsStore.getState().ids.has(pageId)) return page;
  const snapshot = useDatabaseStore.getState().databases[pageId]?.snapshot ?? (await databases.get(pageId));
  return withDatabaseTable(page, databaseTable(snapshot, localDate(new Date())));
}
