export type MenuAction =
  | "favorite"
  | "unfavorite"
  | "share"
  | "copy-link"
  | "copy-contents"
  | "duplicate"
  | "rename"
  | "move"
  | "history"
  | "template"
  | "make-database"
  | "appearance"
  | "font-default"
  | "font-serif"
  | "font-mono"
  | "small-text"
  | "full-width"
  | "ai"
  | "send-to-agent"
  | "copy-for-ai"
  | "lock"
  | "trash"
  | "more"
  | "export"
  | "export-md"
  | "export-docx"
  | "export-pdf"
  | "open-tab"
  | "open-window"
  | "open-side"
  | "open-full";

export interface MenuEntry {
  action: MenuAction;
  label: string;
  shortcut?: string;
  danger?: boolean;
  checked?: boolean;
  children?: MenuEntry[];
}

export type MenuLine = MenuEntry | "line";

export const SHARE: MenuEntry = { action: "share", label: "Share by link" };
export const COPY_LINK: MenuEntry = { action: "copy-link", label: "Copy link" };
export const COPY_CONTENTS: MenuEntry = { action: "copy-contents", label: "Copy page contents" };
export const DUPLICATE: MenuEntry = { action: "duplicate", label: "Duplicate" };
export const RENAME: MenuEntry = { action: "rename", label: "Rename" };
export const MOVE: MenuEntry = { action: "move", label: "Move to" };
export const HISTORY: MenuEntry = { action: "history", label: "Version history" };
export const MAKE_DATABASE: MenuEntry = { action: "make-database", label: "Turn into database" };
export const TRASH: MenuEntry = { action: "trash", label: "Move to Trash", danger: true };
export const OPEN_TAB: MenuEntry = { action: "open-tab", label: "Open in new tab" };
export const OPEN_WINDOW: MenuEntry = { action: "open-window", label: "Open in new window" };
export const OPEN_PEEK: MenuEntry = { action: "open-side", label: "Open in side peek", shortcut: "⌥Click" };
export const OPEN_FILE: MenuEntry = { action: "open-side", label: "Open" };
export const OPEN_FULL: MenuEntry = { action: "open-full", label: "Open in full window" };
export const EXPORT: MenuEntry = {
  action: "export",
  label: "Export",
  children: [
    { action: "export-md", label: "Export as Markdown" },
    { action: "export-docx", label: "Export as Word" },
    { action: "export-pdf", label: "Export as PDF" },
  ],
};
export const AI: MenuEntry = {
  action: "ai",
  label: "Use with AI",
  children: [
    { action: "send-to-agent", label: "Send to agent panel" },
    { action: "copy-for-ai", label: "Copy for AI" },
  ],
};
export const MORE: MenuEntry = { action: "more", label: "More", children: [OPEN_WINDOW, OPEN_PEEK] };
