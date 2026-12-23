import { invoke } from "@tauri-apps/api/core";
import type { TaskEntry } from "./types";

export const tasks = {
  list: (spaceId: number | null) => invoke<TaskEntry[]>("list_page_tasks", { spaceId }),
  setDone: (pageId: number, index: number, text: string, done: boolean) => invoke<void>("set_page_task", { pageId, index, text, done }),
  setDate: (pageId: number, index: number, text: string, date: string | null) => invoke<void>("set_page_task_date", { pageId, index, text, date }),
  add: (spaceId: number, text: string, date: string | null) => invoke<TaskEntry>("add_page_task", { spaceId, text, date }),
};
