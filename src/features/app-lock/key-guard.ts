import { isAppHidden } from "./lock-store";

let installed = false;

function stopShortcutsWhileLocked(event: KeyboardEvent) {
  if (isAppHidden()) event.stopImmediatePropagation();
}

export function installKeyGuard() {
  if (installed) return;
  installed = true;
  window.addEventListener("keydown", stopShortcutsWhileLocked, true);
}
