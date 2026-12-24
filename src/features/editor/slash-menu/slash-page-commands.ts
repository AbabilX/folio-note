import type { Editor } from "@tiptap/core";
import type { ViewKind } from "../../../lib/types";
import { addInlineDatabase } from "../database-block/add-inline-database";
import { useDatabasePickerStore } from "../database-block/database-picker-store";
import { addPageInside } from "./add-page-inside";
import { insertDateAndPick } from "./pick-date";

type PageCommand = (editor: Editor, pageId: number) => void;

const addView =
  (kind: ViewKind): PageCommand =>
  (editor, pageId) =>
    void addInlineDatabase(editor, pageId, kind);

const PAGE_COMMANDS = {
  page: (editor, pageId) => void addPageInside(editor, pageId),
  pickDate: (editor) => insertDateAndPick(editor),
  tableView: addView("table"),
  boardView: addView("board"),
  calendarView: addView("calendar"),
  galleryView: addView("gallery"),
  listView: addView("list"),
  linkedDatabase: (editor) => useDatabasePickerStore.getState().open(editor),
} satisfies Record<string, PageCommand>;

export type PageCommandId = keyof typeof PAGE_COMMANDS;

export function isPageCommand(id: string): id is PageCommandId {
  return id in PAGE_COMMANDS;
}

export function runPageCommand(editor: Editor, id: PageCommandId, pageId: number | null) {
  if (pageId !== null) PAGE_COMMANDS[id](editor, pageId);
}
