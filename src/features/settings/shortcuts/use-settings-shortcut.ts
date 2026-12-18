import { useEffect } from "react";
import { useShortcut } from "../../../lib/shortcuts/use-shortcut";
import { useShortcutsStore } from "../../../stores/shortcuts-store";
import { useSettingsWindow } from "../settings-window/window-store";

export function useSettingsShortcut() {
  useShortcut("open-settings", () => useSettingsWindow.getState().toggle());

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      const window = useSettingsWindow.getState();
      if (event.key !== "Escape" || !window.open || useShortcutsStore.getState().recording) return;
      event.preventDefault();
      event.stopPropagation();
      window.close();
    }
    window.addEventListener("keydown", closeOnEscape, true);
    return () => window.removeEventListener("keydown", closeOnEscape, true);
  }, []);
}
