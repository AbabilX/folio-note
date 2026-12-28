import { formatFileSize } from "../../editor/attachment-node/file-meta";
import type { SharePreview } from "./share-api";

const DAY = 24 * 60 * 60 * 1000;

const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);

function howSoon(end: number, now: number): string {
  const days = Math.round((midnight(end) - midnight(now)) / DAY);
  if (days <= 0) return "today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

/** "Monday, 4 January 2027 at 14:05, in 7 days" */
export function endText(end: number, now: number): string {
  const date = new Date(end);
  const day = date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${day} at ${time}, ${howSoon(end, now)}`;
}

export function filesText(files: number, bytes: number): string {
  if (files === 0) return "No files, only text";
  return `${files} ${files === 1 ? "file" : "files"}, ${formatFileSize(bytes)}`;
}

/** Why this page cannot be sent as it is. Large files are named one by one. */
export function blockers(preview: SharePreview): string[] {
  const large = preview.too_large.map((file) => `“${file.name}” is ${formatFileSize(file.size)}. One file can be 25 MB.`);
  if (preview.too_much) large.push(`The files are ${formatFileSize(preview.bytes)} together. A shared page can have 100 MB.`);
  if (preview.too_many) large.push(`This page has ${preview.files} files. A shared page can have 200.`);
  return large;
}
