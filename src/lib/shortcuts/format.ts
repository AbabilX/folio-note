import { parseCombo } from "./combo";

const MAC_MODIFIERS = { ctrl: "⌃", mod: "⌘", alt: "⌥", shift: "⇧" };
const WINDOWS_MODIFIERS = { ctrl: "Ctrl", mod: "Ctrl", alt: "Alt", shift: "Shift" };
const MAC_KEYS: Record<string, string> = {
  Enter: "↵", Backspace: "⌫", Delete: "⌦", Tab: "⇥", Space: "Space",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
};

export function formatComboParts(comboText: string, mac: boolean): string[] {
  const combo = parseCombo(comboText);
  if (!combo) return [];
  const symbols = mac ? MAC_MODIFIERS : WINDOWS_MODIFIERS;
  const modifiers = mac
    ? [combo.ctrl && symbols.ctrl, combo.mod && symbols.mod, combo.alt && symbols.alt, combo.shift && symbols.shift]
    : [combo.mod && symbols.mod, combo.alt && symbols.alt, combo.shift && symbols.shift];
  const key = mac ? (MAC_KEYS[combo.key] ?? combo.key) : combo.key;
  return [...modifiers.filter((part): part is string => Boolean(part)), key];
}

export function formatComboText(comboText: string, mac: boolean): string {
  return formatComboParts(comboText, mac).join(mac ? "" : "+");
}
