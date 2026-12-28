import { SHORTCUT_ACTIONS, findAction, type ShortcutActionId } from "./actions";
import { normalizeCombo } from "./combo";
import { reservedReason } from "./reserved";

export const DISABLED = "none";

export type ShortcutOverrides = Partial<Record<ShortcutActionId, string>>;
export type ShortcutBindings = Record<ShortcutActionId, string | null>;

export function effectiveCombo(overrides: ShortcutOverrides, id: ShortcutActionId): string | null {
  const override = overrides[id];
  if (override === DISABLED) return null;
  if (override) return override;
  const fallback = findAction(id)?.defaultCombo;
  return fallback && !Object.values(overrides).includes(fallback) ? fallback : null;
}

export function effectiveBindings(overrides: ShortcutOverrides): ShortcutBindings {
  const entries = SHORTCUT_ACTIONS.map((action) => [action.id, effectiveCombo(overrides, action.id)]);
  return Object.fromEntries(entries) as ShortcutBindings;
}

export function findConflict(combo: string, actionId: ShortcutActionId, bindings: ShortcutBindings): ShortcutActionId | null {
  const wanted = normalizeCombo(combo);
  if (!wanted) return null;
  const other = SHORTCUT_ACTIONS.find((action) => action.id !== actionId && bindings[action.id] === wanted);
  return other?.id ?? null;
}

export function cleanOverrides(stored: unknown): ShortcutOverrides {
  if (typeof stored !== "object" || stored === null) return {};
  const clean: ShortcutOverrides = {};
  for (const [id, value] of Object.entries(stored)) {
    const action = findAction(id);
    if (!action || typeof value !== "string") continue;
    const combo = value === DISABLED ? DISABLED : normalizeCombo(value);
    if (!combo || combo === action.defaultCombo) continue;
    if (combo === DISABLED || reservedReason(combo, action.id) === null) clean[action.id] = combo;
  }
  return clean;
}
