import { normalizeCombo } from "./combo";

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
};

export function reservedReason(combo: string): string | null {
  const normalized = normalizeCombo(combo);
  return normalized ? (RESERVED[normalized] ?? null) : null;
}
