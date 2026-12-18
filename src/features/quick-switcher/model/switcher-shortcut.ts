export function isSwitcherShortcut(event: KeyboardEvent): boolean {
  const command = event.metaKey || event.ctrlKey;
  if (!command || event.shiftKey || event.altKey) return false;
  return event.key.toLowerCase() === "k";
}
