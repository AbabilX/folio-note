import { useShortcutsStore } from "../../stores/shortcuts-store";
import type { ShortcutActionId } from "./actions";
import { effectiveCombo } from "./bindings";
import { formatComboText } from "./format";
import { IS_MAC } from "./platform";

export function useShortcutLabel(actionId?: ShortcutActionId): string | undefined {
  const overrides = useShortcutsStore((state) => state.overrides);
  const combo = actionId ? effectiveCombo(overrides, actionId) : null;
  return combo ? formatComboText(combo, IS_MAC) : undefined;
}
