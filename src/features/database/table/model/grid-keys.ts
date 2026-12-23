export type GridKey = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "isComposing" | "keyCode">;

export type GridCommand =
  | { type: "move"; rows: number; columns: number; extend: boolean }
  | { type: "tab"; direction: 1 | -1 }
  | { type: "edit"; draft: string | null }
  | { type: "space" | "compose" | "clear" | "undo" | "redo" | "select-all" | "open" | "escape" };

const COMPOSING_KEY_CODE = 229;
const PAGE_ROWS = 10;

const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const JUMPS: Record<string, [number, number]> = {
  Home: [0, -Infinity],
  End: [0, Infinity],
  PageUp: [-PAGE_ROWS, 0],
  PageDown: [PAGE_ROWS, 0],
};

const toEdge = (distance: number) => (distance === 0 ? 0 : distance * Infinity);

function moveCommand(key: string, mod: boolean, extend: boolean): GridCommand | null {
  const arrow = ARROWS[key];
  if (arrow) return { type: "move", rows: mod ? toEdge(arrow[0]) : arrow[0], columns: mod ? toEdge(arrow[1]) : arrow[1], extend };
  const jump = JUMPS[key];
  return jump ? { type: "move", rows: jump[0], columns: jump[1], extend } : null;
}

function modCommand(key: string, shift: boolean): GridCommand | null {
  const letter = key.toLowerCase();
  if (letter === "z") return { type: shift ? "redo" : "undo" };
  if (letter === "y") return { type: "redo" };
  if (letter === "a") return { type: "select-all" };
  return key === "Enter" ? { type: "open" } : null;
}

function isTypedText(key: string): boolean {
  return [...key].length === 1 || !/^[A-Za-z0-9]+$/.test(key);
}

export function gridCommand(event: GridKey, mac: boolean): GridCommand | null {
  const { key, shiftKey, altKey } = event;
  if (event.isComposing || event.keyCode === COMPOSING_KEY_CODE || key === "Process" || key === "Dead") return { type: "compose" };

  const isAltGraph = !mac && event.ctrlKey && altKey;
  const mod = !isAltGraph && (mac ? event.metaKey : event.ctrlKey);
  const move = moveCommand(key, mod, shiftKey);
  if (move) return move;
  if (mod) return modCommand(key, shiftKey);
  if (!isAltGraph && (event.ctrlKey || event.metaKey)) return null;

  if (key === "Tab") return { type: "tab", direction: shiftKey ? -1 : 1 };
  if (key === "Enter" || key === "F2") return { type: "edit", draft: null };
  if (key === "Backspace" || key === "Delete") return { type: "clear" };
  if (key === "Escape") return { type: "escape" };
  if (key === " ") return { type: "space" };
  return isTypedText(key) ? { type: "edit", draft: key } : null;
}
