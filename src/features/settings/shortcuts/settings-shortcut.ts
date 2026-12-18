export function isSettingsShortcut(event: KeyboardEvent) {
  const command = event.metaKey || event.ctrlKey;
  return command && !event.shiftKey && !event.altKey && event.key === ",";
}
