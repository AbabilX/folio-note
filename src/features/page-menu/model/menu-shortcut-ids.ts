import type { ShortcutActionId } from "../../../lib/shortcuts/actions";
import type { MenuAction } from "./menu-entries";

export const MENU_SHORTCUT_IDS: Partial<Record<MenuAction, ShortcutActionId>> = {
  "copy-link": "copy-page-link",
  duplicate: "duplicate-page",
  rename: "rename-page",
  move: "move-page",
  "open-tab": "open-page-in-tab",
};
