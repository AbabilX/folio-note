import { fractionOf } from "../../../../components/liquid-fill";
import type { ImportProgress, ImportSummary } from "./import-types";

function count(number: number, word: string): string {
  return `${number} ${word}${number === 1 ? "" : "s"}`;
}

export function importDoneText(summary: ImportSummary): string {
  const parts = [`Imported ${count(summary.pages, "page")} and ${count(summary.files, "file")}`];
  const links = summary.links_unresolved > 0 ? `, ${summary.links_unresolved} left as text` : "";
  if (summary.links_resolved > 0 || summary.links_unresolved > 0) parts.push(`${count(summary.links_resolved, "link")} connected${links}`);
  if (summary.skipped > 0) parts.push(`${count(summary.skipped, "item")} skipped`);
  return parts.join(". ");
}

export function importProgressText(progress: ImportProgress | null): string {
  return progress ? `Importing… ${progress.done} of ${progress.total}` : "Importing…";
}

export function importProgressFraction(progress: ImportProgress | null): number | undefined {
  return progress ? fractionOf(progress.done, progress.total) : undefined;
}
