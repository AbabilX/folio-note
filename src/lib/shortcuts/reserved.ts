import { normalizeCombo } from "./combo";
import type { ShortcutActionId } from "./actions";

const RESERVED: Record<string, string> = {
  "Mod+Q": "It quits the app.",
  "Mod+H": "It hides the app.",
  "Mod+M": "It minimizes the window.",
  "Mod+C": "It copies text.",
  "Mod+V": "It pastes text.",
  "Mod+X": "It cuts text.",
  "Mod+Z": "It undoes your last change.",
  "Mod+Shift+Z": "It redoes your last change.",
  "Mod+A": "It selects everything.",
  "Mod+Tab": "It switches between apps.",
  "Mod+Y": "It redoes your last change.",
  "Mod+B": "It makes text bold.",
  "Mod+I": "It makes text italic.",
  "Mod+U": "It underlines text.",
  "Mod+E": "It makes text inline code.",
  "Mod+Shift+S": "It strikes text through.",
  "Mod+Shift+H": "It highlights text.",
  "Mod+Shift+B": "It makes a quote.",
  "Mod+Shift+7": "It makes a numbered list.",
  "Mod+Shift+8": "It makes a bullet list.",
  "Mod+Shift+9": "It makes a to-do list.",
  "Mod+Alt+0": "It makes normal text.",
  "Mod+Alt+1": "It makes a heading.",
  "Mod+Alt+2": "It makes a heading.",
  "Mod+Alt+3": "It makes a heading.",
  "Mod+Alt+4": "It makes a heading.",
  "Mod+Alt+5": "It makes a heading.",
  "Mod+Alt+6": "It makes a heading.",
  "Mod+Alt+C": "It makes a code block.",
  "Mod+Enter": "It adds a line break in the editor.",
};

export function reservedReason(combo: string, actionId?: ShortcutActionId): string | null {
  const normalized = normalizeCombo(combo);
  if (actionId === "toggle-sidebar" && normalized === "Mod+B") return null;
  return normalized ? (RESERVED[normalized] ?? null) : null;
}
