import type { AnyExtension } from "@tiptap/core";
import { rememberAttachment } from "../lib/attachment-cache";
import type { ProblemReason } from "./messages/host-messages";
import type { FolderItem, SharedFolder } from "./note/read-folder";
import { readNote, type SharedNote } from "./note/read-note";
import { ItemChips, type ItemLabel } from "./page/item-chips";
import { fitsSchema, loadViewerExtensions } from "./page/viewer-extensions";

export interface OpenNote {
  note: SharedNote;
  extensions: AnyExtension[];
}

export type OpenItem = ({ kind: "page" } & OpenNote) | Extract<FolderItem, { kind: "file" }>;

export interface OpenFolder {
  folder: Omit<SharedFolder, "items"> & { items: OpenItem[] };
}

const labelOf = (item: FolderItem): ItemLabel => (item.kind === "page" ? item.note : item);

/** Null when the page holds something this viewer does not know. */
async function openPage(note: SharedNote, labels: ItemLabel[] = []): Promise<OpenNote | null> {
  const known = await loadViewerExtensions(note.doc);
  const extensions = labels.length > 0 ? [...known, ItemChips.configure({ labels })] : known;
  return fitsSchema(note.doc, extensions) ? { note, extensions } : null;
}

/** Every page is checked now, so that a bad one is said at the start and not at a later choice. */
async function openItems(items: FolderItem[]): Promise<OpenItem[] | null> {
  const labels = items.map(labelOf);
  const opened: OpenItem[] = [];
  for (const item of items) {
    if (item.kind === "file") {
      opened.push(item);
      continue;
    }
    const page = await openPage(item.note, labels);
    if (!page) return null;
    opened.push({ kind: "page", ...page });
  }
  return opened;
}

export async function openNote(value: unknown): Promise<OpenNote | OpenFolder | { reason: ProblemReason }> {
  const result = readNote(value);
  if ("reason" in result) return result;
  if ("note" in result) {
    const page = await openPage(result.note);
    if (!page) return { reason: "invalid" };
    page.note.attachments.forEach(rememberAttachment);
    return page;
  }
  const items = await openItems(result.folder.items);
  if (!items) return { reason: "invalid" };
  result.folder.attachments.forEach(rememberAttachment);
  return { folder: { ...result.folder, items } };
}
