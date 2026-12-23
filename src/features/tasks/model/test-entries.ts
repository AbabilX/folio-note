import type { TaskEntry, TreeNode } from "../../../lib/types";

export function page(id: number, title = `Page ${id}`, spaceId = 1): TreeNode {
  return { id, space_id: spaceId, parent_id: null, kind: "page", title, icon: "", position: id, locked: false, layout: "normal", attachment_id: null, updated_at: id, favorite_at: null, trashed_at: null };
}

export function entry(change: Partial<TaskEntry> = {}): TaskEntry {
  return { page: page(1), index: 0, text: "Task", done: false, date: null, ...change };
}
