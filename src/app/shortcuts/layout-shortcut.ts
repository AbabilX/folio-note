export type Side = "left" | "right";

export function layoutShortcut(event: KeyboardEvent): Side | null {
  const command = event.metaKey || event.ctrlKey;
  if (!command || event.shiftKey || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (key === "b") return "left";
  if (key === "l") return "right";
  return null;
}
