import type { Attachment } from "../../lib/types";
import { MAX_ITEMS } from "../links/item-link";
import { isIcon, isTitle, readPage, type SharedNote } from "./read-page";

export type FolderItem =
  | { kind: "page"; note: SharedNote }
  /** `file` is null when it was lost or its address is not trusted. */
  | { kind: "file"; title: string; icon: string; file: Attachment | null };

export interface SharedFolder {
  title: string;
  icon: string;
  items: FolderItem[];
  attachments: Map<string, Attachment>;
}

function readItem(value: unknown, attachments: Map<string, Attachment>, items: number): FolderItem | null {
  const { kind, title, icon, page, file } = (value ?? {}) as Record<string, unknown>;
  if (kind === "page") {
    const note = readPage(title, page, attachments, items);
    return note && { kind, note };
  }
  if (kind !== "file" || !isTitle(title) || !isIcon(icon) || typeof file !== "string") return null;
  const found = file === "missing" ? undefined : attachments.get(file);
  return { kind, title: title as string, icon: icon as string, file: found ?? null };
}

/** The whole folder, or null: a folder with one unsound item is not shown at all. */
export function readFolder(title: unknown, folder: unknown, attachments: Map<string, Attachment>): SharedFolder | null {
  const { icon, items } = (folder ?? {}) as Record<string, unknown>;
  if (!isTitle(title) || !isIcon(icon) || !Array.isArray(items) || items.length < 1 || items.length > MAX_ITEMS) return null;
  const read: FolderItem[] = [];
  for (const value of items) {
    const item = readItem(value, attachments, items.length);
    if (!item) return null;
    read.push(item);
  }
  return { title: title as string, icon: icon as string, items: read, attachments };
}
