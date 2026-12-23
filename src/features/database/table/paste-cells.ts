import { useToastStore } from "../../../stores/toast-store";
import { useDatabaseStore } from "../store";
import type { PastePlan } from "./model/paste-plan";

const MOST_NEW_ROWS = 500;
const SLOW_FROM = 20;

interface PasteCount {
  added: number;
  skipped: number;
  left: number;
}

const counted = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function pasteReport({ added, skipped, left }: PasteCount): string | null {
  const parts = [
    added > 0 && `${counted(added, "row")} added`,
    skipped > 0 && `${counted(skipped, "value")} did not fit and ${skipped === 1 ? "was" : "were"} left out`,
    left > 0 && `${left} more rows were not pasted`,
  ];
  return parts.filter(Boolean).join(". ") || null;
}

export async function pasteCells(databaseId: number, { changes, newRows, skipped }: PastePlan) {
  const { setCells, addRow } = useDatabaseStore.getState();
  const toast = useToastStore.getState();
  if (changes.length > 0) setCells(databaseId, changes);
  if (newRows.length >= SLOW_FROM) toast.showWorking("Adding rows");

  let added = 0;
  for (const values of newRows.slice(0, MOST_NEW_ROWS)) {
    if ((await addRow(databaseId, values)) === null) return;
    added += 1;
    if (newRows.length >= SLOW_FROM) toast.setProgress(added / Math.min(newRows.length, MOST_NEW_ROWS));
  }
  const report = pasteReport({ added, skipped, left: Math.max(0, newRows.length - MOST_NEW_ROWS) });
  if (report) toast.show(report);
}
