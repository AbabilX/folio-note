type KeyPress = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey">;

export function closesMathEditor(event: KeyPress, display: boolean): boolean {
  if (event.key === "Escape") return true;
  if (event.key !== "Enter") return false;
  return !display || event.metaKey || event.ctrlKey;
}
