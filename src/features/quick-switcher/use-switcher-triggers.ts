import { useEffect } from "react";
import { useShortcut } from "../../lib/shortcuts/use-shortcut";

export const OPEN_SWITCHER_EVENT = "cairn:open-switcher";

export function useSwitcherTriggers(toggle: () => void, open: () => void) {
  useShortcut("quick-switcher", toggle);

  useEffect(() => {
    window.addEventListener(OPEN_SWITCHER_EVENT, open);
    return () => window.removeEventListener(OPEN_SWITCHER_EVENT, open);
  }, [open]);
}
