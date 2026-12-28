import type { JSONContent } from "@tiptap/react";
import { databaseIdOf, type ReadableDatabase } from "../../export/readable/readable-page";

/** Each database in the page becomes its title and a plain table, as in an export. */
export function withDatabaseTables(page: JSONContent, databases: Map<number, ReadableDatabase>): JSONContent {
  const content = (page.content ?? []).flatMap((block) => {
    const database = databases.get(databaseIdOf(block) ?? -1);
    if (!database) return [block];
    return [{ type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: database.title }] }, database.table];
  });
  return { ...page, content };
}
