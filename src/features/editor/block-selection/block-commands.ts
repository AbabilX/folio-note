import { comboFromEvent } from "../../../lib/shortcuts/combo";

export type BlockCommand =
  | "outer" | "up" | "down" | "extend-up" | "extend-down" | "all"
  | "move-up" | "move-down" | "indent" | "outdent" | "delete" | "duplicate"
  | "text-start" | "text-end" | "type" | "format" | "menu" | "nothing";

const PLAIN_KEYS: Record<string, BlockCommand> = {
  Escape: "outer",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "text-start",
  ArrowRight: "text-end",
  Tab: "indent",
  "Shift+ArrowUp": "extend-up",
  "Shift+ArrowDown": "extend-down",
  "Shift+Tab": "outdent",
};

const COMBOS: Record<string, BlockCommand> = {
  "Mod+A": "all",
  "Mod+D": "duplicate",
  "Mod+/": "menu",
  "Mod+Shift+ArrowUp": "move-up",
  "Mod+Shift+ArrowDown": "move-down",
};

const FORMAT_COMBOS = new Set([
  "Mod+B", "Mod+I", "Mod+U", "Mod+E", "Mod+Shift+S", "Mod+Shift+H", "Mod+Shift+B", "Mod+Shift+7", "Mod+Shift+8", "Mod+Shift+9",
  "Mod+Alt+0", "Mod+Alt+1", "Mod+Alt+2", "Mod+Alt+3", "Mod+Alt+4", "Mod+Alt+5", "Mod+Alt+6", "Mod+Alt+C",
]);

const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock", "Fn"]);
const INPUT_METHOD_KEY_CODE = 229;

function startsInputMethod(event: KeyboardEvent): boolean {
  return event.keyCode === INPUT_METHOD_KEY_CODE || event.key === "Dead" || event.key === "Process";
}

function typesLetter(event: KeyboardEvent): boolean {
  const usesAltGr = event.ctrlKey && event.altKey;
  return event.key.length === 1 && !event.metaKey && (!event.ctrlKey || usesAltGr);
}

function plainCommand(event: KeyboardEvent): BlockCommand | null {
  if (event.key === "Backspace" || event.key === "Delete") return "delete";
  if (event.key === "Enter") return "text-end";
  if (event.metaKey || event.ctrlKey || event.altKey) return null;
  return PLAIN_KEYS[event.shiftKey ? `Shift+${event.key}` : event.key] ?? null;
}

export function movesBlocks(event: KeyboardEvent, mac: boolean): "up" | "down" | null {
  const command = COMBOS[comboFromEvent(event, mac) ?? ""];
  if (command === "move-up") return "up";
  return command === "move-down" ? "down" : null;
}

export function blockCommandFor(event: KeyboardEvent, mac: boolean): BlockCommand | null {
  if (MODIFIER_KEYS.has(event.key)) return null;
  if (startsInputMethod(event)) return "type";
  const plain = plainCommand(event);
  if (plain) return plain;
  const combo = comboFromEvent(event, mac) ?? "";
  if (COMBOS[combo]) return COMBOS[combo];
  if (FORMAT_COMBOS.has(combo)) return "format";
  if (mac && event.ctrlKey && !event.metaKey) return "nothing";
  return typesLetter(event) ? "type" : null;
}
