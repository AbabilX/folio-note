import { formatFileSize } from "../../editor/attachment-node/file-meta";
import { MAX_ITEMS } from "../../../web-viewer/links/item-link";
import { folderProblem } from "../document/folder-items";
import type { SharePreview } from "./share-api";

const DAY = 24 * 60 * 60 * 1000;
const PAGE_MEGABYTES = 100;
/** The files of a shared folder, all together (FOLIO_SHARE.md, section 2). */
const FOLDER_MEGABYTES = 25;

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

export function folderFilesText(files: number, bytes: number): string {
  const text = filesText(files, bytes);
  return files === 0 ? text : `${text} of ${FOLDER_MEGABYTES} MB`;
}

/** Why this cannot be sent as it is. Large files are named one by one. */
export function blockers(preview: SharePreview, isFolder = false): string[] {
  const kind = isFolder ? "folder" : "page";
  const large = preview.too_large.map((file) => `“${file.name}” is ${formatFileSize(file.size)}. One file can be 25 MB.`);
  if (preview.too_much) large.push(`The files are ${formatFileSize(preview.bytes)} together. A shared ${kind} can have ${isFolder ? FOLDER_MEGABYTES : PAGE_MEGABYTES} MB.`);
  if (preview.too_many) large.push(`This ${kind} has ${preview.files} files. A shared ${kind} can have 200.`);
  return large;
}

/** The same for what the dialog shows. `items` is how many a folder has, and not given for a page. */
export function allBlockers(preview: SharePreview | null, items?: number): string[] {
  const isFolder = items !== undefined;
  const problem = isFolder ? folderProblem(items) : null;
  const wrongCount = {
    folder_empty: "This folder has no pages or files to share.",
    too_many_items: `A shared folder can have ${MAX_ITEMS} pages and files. This one has ${items}.`,
  };
  return [...(problem ? [wrongCount[problem]] : []), ...(preview ? blockers(preview, isFolder) : [])];
}
