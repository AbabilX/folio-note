import { useEffect } from "react";
import { useSettingsWindow } from "../settings-window/window-store";
import { isSettingsShortcut } from "./settings-shortcut";

export function useSettingsShortcut() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const window = useSettingsWindow.getState();
      if (isSettingsShortcut(event)) {
        event.preventDefault();
        window.toggle();
        return;
      }
      if (event.key === "Escape" && window.open) {
        event.preventDefault();
        event.stopPropagation();
        window.close();
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
}
