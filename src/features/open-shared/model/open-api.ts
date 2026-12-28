import type { JSONContent } from "@tiptap/react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { TreeNode } from "../../../lib/types";

export interface PageToSave {
  icon: string;
  layout: unknown;
  doc: JSONContent;
}

export interface SharedPage {
  title: string;
  owner: string;
  files: number;
  bytes: number;
  /** From a stranger. Clean it before anything else. */
  page: { icon: string; layout: unknown; doc: unknown };
}

export const openApi = {
  takeLink: () => invoke<string | null>("take_shared_link"),
  look: (link: string) => invoke<SharedPage>("look_at_shared", { link }),
  save: (spaceId: number, page: PageToSave) => invoke<TreeNode>("save_shared", { spaceId, page: JSON.stringify(page) }),
  close: () => invoke<void>("close_shared"),
  onArrived: (handle: () => void) => listen("folio://shared-link", handle),
};
