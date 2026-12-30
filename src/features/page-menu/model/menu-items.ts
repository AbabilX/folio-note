import type { TreeNode } from "../../../lib/types";
import {
  AI, COPY_CONTENTS, COPY_LINK, DUPLICATE, EXPORT, HISTORY, MAKE_DATABASE, MORE, MOVE, OPEN_FILE, OPEN_FULL,
  OPEN_PEEK, OPEN_TAB, OPEN_WINDOW, RENAME, SHARE, TRASH, type MenuEntry, type MenuLine,
} from "./menu-entries";
import { parseLayout } from "./page-layout";

export type { MenuAction, MenuEntry, MenuLine } from "./menu-entries";

export type MenuNode = Pick<TreeNode, "kind" | "favorite_at" | "locked" | "layout"> & { template?: boolean; database?: boolean; canShare?: boolean };
export type MenuVariant = "row" | "header";

function favoriteEntry(favorite: boolean): MenuEntry {
  return favorite
    ? { action: "unfavorite", label: "Remove from Favorites" }
    : { action: "favorite", label: "Add to Favorites" };
}

function templateEntry(on: boolean | undefined): MenuEntry {
  return { action: "template", label: "Use as template", checked: Boolean(on) };
}

function shareEntries({ canShare }: MenuNode): MenuEntry[] {
  return canShare ? [SHARE] : [];
}

function databaseEntries({ locked, database }: MenuNode): MenuEntry[] {
  return locked || database ? [] : [MAKE_DATABASE];
}

function appearanceEntry(layout: string): MenuEntry {
  const { font, small, full } = parseLayout(layout);
  return {
    action: "appearance",
    label: "Appearance & layout",
    children: [
      { action: "font-default", label: "Default font", checked: font === "default" },
      { action: "font-serif", label: "Serif font", checked: font === "serif" },
      { action: "font-mono", label: "Mono font", checked: font === "mono" },
      { action: "small-text", label: "Small text", checked: small },
      { action: "full-width", label: "Full width", checked: full },
    ],
  };
}

function headerItems(node: MenuNode): MenuLine[] {
  const lock: MenuEntry = { action: "lock", label: "Lock page", checked: node.locked };
  return [
    ...shareEntries(node), COPY_LINK, COPY_CONTENTS, DUPLICATE, MOVE, HISTORY, templateEntry(node.template), ...databaseEntries(node), "line",
    appearanceEntry(node.layout), AI, EXPORT, lock, "line", TRASH, "line", MORE,
  ];
}

export function menuItems(node: MenuNode, variant: MenuVariant = "row"): MenuLine[] {
  if (variant === "header" && node.kind === "page") return headerItems(node);
  const star = favoriteEntry(node.favorite_at !== null);
  if (node.kind === "folder") return [star, "line", ...shareEntries(node), DUPLICATE, RENAME, MOVE, TRASH];
  if (node.kind === "file") return [star, "line", RENAME, MOVE, TRASH, "line", OPEN_FILE, OPEN_FULL];
  return [star, "line", ...shareEntries(node), COPY_LINK, DUPLICATE, RENAME, MOVE, templateEntry(node.template), ...databaseEntries(node), TRASH, "line", OPEN_TAB, OPEN_WINDOW, OPEN_PEEK];
}

function leaves(lines: MenuLine[]): MenuEntry[] {
  return lines.flatMap((line) => (line === "line" ? [] : line.children ? leaves(line.children) : [line]));
}

export function filterMenu(lines: MenuLine[], query: string): MenuLine[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return lines;
  return leaves(lines).filter((entry) => entry.label.toLowerCase().includes(wanted));
}

export function pickable(lines: MenuLine[]): MenuEntry[] {
  return lines.filter((line): line is MenuEntry => line !== "line");
}
