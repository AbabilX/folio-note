export type MenuShortcut = "duplicate" | "rename" | "move" | "open-tab" | "copy-link";

export function menuShortcut(event: KeyboardEvent): MenuShortcut | null {
  const command = event.metaKey || event.ctrlKey;
  if (!command) return null;
  if (event.altKey) return !event.shiftKey && event.code === "KeyL" ? "copy-link" : null;
  const key = event.key.toLowerCase();
  if (!event.shiftKey) return key === "d" ? "duplicate" : null;
  if (key === "r") return "rename";
  if (key === "p") return "move";
  if (key === "enter") return "open-tab";
  return null;
}
