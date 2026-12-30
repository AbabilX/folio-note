import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { ShareFolder } from "../document/share-folder";
import type { SharePage } from "../document/share-page";

export type ShareDays = 7 | 15;

/** What one link holds: a page or a folder. */
export type ShareContent = { page: SharePage } | { folder: ShareFolder };

export interface LiveLink {
  url: string;
  days: number;
  updated_at: number;
  expires_at: number;
}

export interface SharePreview {
  files: number;
  bytes: number;
  too_large: { name: string; size: number }[];
  too_many: boolean;
  too_much: boolean;
}

export interface ShareProgress {
  /** Null while a shared page of somebody else is fetched. */
  page_id: number | null;
  done: number;
  total: number;
}

/** Rust does all network work. The sign-in never comes here. */
export const shareApi = {
  ready: () => invoke<{ share: boolean; open: boolean }>("share_ready"),
  link: (pageId: number) => invoke<LiveLink | null>("share_link", { pageId }),
  preview: (content: ShareContent) => invoke<SharePreview>("share_preview", { content: JSON.stringify(content) }),
  /** With days it makes a link, without it sends the newest text to the one there is. */
  send: (pageId: number, title: string, content: ShareContent, days: ShareDays | null) =>
    invoke<LiveLink>("share_send", { pageId, title, content: JSON.stringify(content), days }),
  setDays: (pageId: number, days: ShareDays) => invoke<LiveLink>("share_set_days", { pageId, days }),
  turnOff: (pageId: number) => invoke<void>("share_turn_off", { pageId }),
  cancel: () => invoke<void>("share_cancel"),
  onProgress: (handle: (progress: ShareProgress) => void) => listen<ShareProgress>("share-progress", (event) => handle(event.payload)),
};
