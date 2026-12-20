import type { ExportDone, RestorePreview } from "./backup-types";

const UNITS = ["B", "KB", "MB", "GB"];

export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return unit === 0 ? `${bytes} B` : `${value.toFixed(1)} ${UNITS[unit]}`;
}

function count(number: number, word: string): string {
  return `${number} ${word}${number === 1 ? "" : "s"}`;
}

export function exportDoneText(done: ExportDone): string {
  const text = `Exported ${count(done.pages, "page")} and ${count(done.files + done.attachments, "file")}`;
  return done.skipped > 0 ? `${text}. ${count(done.skipped, "item")} could not be included` : text;
}

export function lastBackupText(seconds: number | null): string {
  if (seconds === null) return "No automatic backup yet.";
  return `Last automatic backup: ${new Date(seconds * 1000).toLocaleString()}`;
}

export function restoreAskText(preview: RestorePreview): string {
  const size = `${count(preview.files, "file")}, ${formatBytes(preview.bytes)}`;
  return `This replaces all your notes with the ones in the backup (${size}). A safety backup of your current notes is saved first.`;
}
