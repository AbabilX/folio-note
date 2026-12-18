import { SHORTCUT_ACTIONS, type ShortcutAction } from "./actions";
import type { ShortcutBindings } from "./bindings";
import { formatComboText } from "./format";

export function filterActions(query: string, bindings: ShortcutBindings, mac: boolean): ShortcutAction[] {
  const words = query.trim().toLowerCase();
  if (!words) return [...SHORTCUT_ACTIONS];
  return SHORTCUT_ACTIONS.filter((action) => {
    const combo = bindings[action.id];
    const shown = combo ? formatComboText(combo, mac) : "";
    return [action.label, action.group, shown].some((text) => text.toLowerCase().includes(words));
  });
}
