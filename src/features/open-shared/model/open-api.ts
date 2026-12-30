import type { JSONContent } from "@tiptap/react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { TreeNode } from "../../../lib/types";

export interface PageToSave {
  icon: string;
  layout: unknown;
  doc: JSONContent;
}

export type ItemToSave = { kind: "page"; title: string; page: PageToSave } | { kind: "file"; title: string; icon: string; file: string };

export interface FolderToSave {
  icon: string;
  items: ItemToSave[];
}

export type ContentToSave = { page: PageToSave } | { folder: FolderToSave };

/** A page as a stranger sent it. */
export interface SharedPage {
  icon: string;
  layout: unknown;
  doc: unknown;
}

export interface SharedNote {
  title: string;
  owner: string;
  files: number;
  bytes: number;
  /** A page or a folder from a stranger. Clean it before anything else. */
  content: unknown;
}

export const openApi = {
  takeLink: () => invoke<string | null>("take_shared_link"),
  look: (link: string) => invoke<SharedNote>("look_at_shared", { link }),
  save: (spaceId: number, content: ContentToSave) => invoke<TreeNode>("save_shared", { spaceId, content: JSON.stringify(content) }),
  close: () => invoke<void>("close_shared"),
  onArrived: (handle: () => void) => listen("folio://shared-link", handle),
};
