export interface TaskKeyPress {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  onRow: boolean;
  index: number;
  count: number;
}

export type TaskKeyAction = { type: "move"; index: number } | { type: "toggle" | "open" | "date" | "close" };

const STEPS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };

export function taskKeyAction(press: TaskKeyPress): TaskKeyAction | null {
  const { key, onRow, index, count } = press;
  if (press.metaKey || press.ctrlKey || press.altKey || count === 0) return null;
  if (key in STEPS) return { type: "move", index: Math.min(count - 1, Math.max(0, index + STEPS[key])) };
  if (key === "Escape") return { type: "close" };
  if (key.toLowerCase() === "d") return { type: "date" };
  if (!onRow) return null;
  if (key === " ") return { type: "toggle" };
  return key === "Enter" ? { type: "open" } : null;
}
