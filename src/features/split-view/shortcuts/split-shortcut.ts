export type SplitAction = "toggle-side" | "close-tab";

export function splitShortcut(event: KeyboardEvent): SplitAction | null {
  const command = event.metaKey || event.ctrlKey;
  if (!command || event.shiftKey || event.altKey) return null;
  if (event.key === "\\" || event.code === "Backslash") return "toggle-side";
  if (event.key.toLowerCase() === "w") return "close-tab";
  return null;
}
