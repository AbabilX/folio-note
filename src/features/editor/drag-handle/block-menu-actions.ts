import { ArrowDown02Icon, ArrowUp02Icon, Copy01Icon, Copy02Icon, Delete02Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { EditorState } from "@tiptap/pm/state";
import { formatComboText } from "../../../lib/shortcuts/format";
import { IS_MAC } from "../../../lib/shortcuts/platform";
import type { BlockRange } from "../block-selection/block-range";
import { moveBlocks } from "../block-selection/move-blocks";

export type MenuActionId = "copy" | "duplicate" | "add-below" | "move-up" | "move-down" | "delete";

export interface MenuAction {
  id: MenuActionId;
  title: string;
  icon: IconSvgElement;
  hint?: string;
}

const hint = (combo: string) => formatComboText(combo, IS_MAC);

const ACTIONS: MenuAction[] = [
  { id: "copy", title: "Copy", icon: Copy02Icon, hint: hint("Mod+C") },
  { id: "duplicate", title: "Duplicate", icon: Copy01Icon, hint: hint("Mod+D") },
  { id: "add-below", title: "Add below", icon: PlusSignIcon },
  { id: "move-up", title: "Move up", icon: ArrowUp02Icon, hint: hint("Mod+Shift+ArrowUp") },
  { id: "move-down", title: "Move down", icon: ArrowDown02Icon, hint: hint("Mod+Shift+ArrowDown") },
  { id: "delete", title: "Delete", icon: Delete02Icon, hint: IS_MAC ? "⌫" : "Del" },
];

export function menuActions(state: EditorState, range: BlockRange, editable: boolean): MenuAction[] {
  if (!editable) return ACTIONS.filter((action) => action.id === "copy");
  return ACTIONS.filter((action) => {
    if (action.id === "move-up") return moveBlocks(state, range, "up") !== null;
    return action.id !== "move-down" || moveBlocks(state, range, "down") !== null;
  });
}
