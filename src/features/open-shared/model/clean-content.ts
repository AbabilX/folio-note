import { MAX_ITEMS } from "../../../web-viewer/links/item-link";
import { cleanPage, LONGEST_ICON } from "./clean-page";
import type { ContentToSave, FolderToSave, ItemToSave, SharedPage } from "./open-api";

/** A stranger's title or file name never gets longer than this. */
const LONGEST_TITLE = 500;
const LONGEST_FILE_ID = 200;

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields => typeof value === "object" && value !== null && !Array.isArray(value);
const shortIcon = (icon: string) => (icon.length <= LONGEST_ICON ? icon : "");

function soundPage(page: unknown, items: number) {
  return isObject(page) && typeof page.icon === "string" ? cleanPage(page as unknown as SharedPage, items) : null;
}

function cleanItem(item: unknown, items: number): ItemToSave | null {
  if (!isObject(item) || typeof item.title !== "string") return null;
  const title = item.title.slice(0, LONGEST_TITLE);
  if (item.kind === "page") {
    const page = soundPage(item.page, items);
    return page && { kind: "page", title, page };
  }
  const { kind, icon, file } = item;
  if (kind !== "file" || typeof icon !== "string" || typeof file !== "string") return null;
  return file && file.length <= LONGEST_FILE_ID ? { kind, title, icon: shortIcon(icon), file } : null;
}

function cleanFolder(folder: unknown): FolderToSave | null {
  if (!isObject(folder) || typeof folder.icon !== "string" || !Array.isArray(folder.items)) return null;
  const count = folder.items.length;
  if (count === 0 || count > MAX_ITEMS) return null;
  const items = folder.items.map((item) => cleanItem(item, count));
  return items.every((item) => item !== null) ? { icon: shortIcon(folder.icon), items } : null;
}

/** What somebody shared, rebuilt from only what is known, or null when any part of it is not sound. */
export function cleanContent(content: unknown): ContentToSave | null {
  if (!isObject(content) || "page" in content === "folder" in content) return null;
  if ("folder" in content) {
    const folder = cleanFolder(content.folder);
    return folder && { folder };
  }
  const page = soundPage(content.page, 0);
  return page && { page };
}
