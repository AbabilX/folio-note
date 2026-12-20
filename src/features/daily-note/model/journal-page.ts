import type { TreeNode } from "../../../lib/types";
import { isDateTitle } from "./local-clock";

export const JOURNAL_FOLDER = "Journal";

export function journalDate(nodes: TreeNode[], page: TreeNode): string | null {
  if (page.kind !== "page" || !isDateTitle(page.title)) return null;
  const parent = nodes.find((node) => node.id === page.parent_id);
  const inJournal = parent?.kind === "folder" && parent.title === JOURNAL_FOLDER && parent.parent_id === null;
  return inJournal ? page.title : null;
}

export interface JournalNeighbors {
  previousId: number | null;
  nextId: number | null;
  canOpenToday: boolean;
}

export function journalNeighbors(nodes: TreeNode[], page: TreeNode, today: string): JournalNeighbors {
  const date = page.title;
  const days = nodes
    .map((node) => ({ id: node.id, date: journalDate(nodes, node) }))
    .filter((day): day is { id: number; date: string } => day.date !== null)
    .sort((left, right) => left.date.localeCompare(right.date));
  const older = days.filter((day) => day.date < date);
  const newer = days.filter((day) => day.date > date);
  const nextId = newer[0]?.id ?? null;
  return { previousId: older[older.length - 1]?.id ?? null, nextId, canOpenToday: nextId === null && date < today };
}
