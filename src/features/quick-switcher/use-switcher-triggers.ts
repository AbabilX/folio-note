import { useEffect } from "react";
import { isSwitcherShortcut } from "./model/switcher-shortcut";

export const OPEN_SWITCHER_EVENT = "cairn:open-switcher";

export function useSwitcherTriggers(toggle: () => void, open: () => void) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isSwitcherShortcut(event)) return;
      event.preventDefault();
      event.stopPropagation();
      toggle();
    }
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener(OPEN_SWITCHER_EVENT, open);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener(OPEN_SWITCHER_EVENT, open);
    };
  }, [toggle, open]);
}
