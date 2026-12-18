import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { useSettingsWindow } from "../settings-window/window-store";

const OPEN_SETTINGS_EVENT = "folio://open-settings";

export function useSettingsMenuEvent() {
  useEffect(() => {
    const stop = listen(OPEN_SETTINGS_EVENT, () => useSettingsWindow.getState().show());
    return () => {
      void stop.then((unlisten) => unlisten());
    };
  }, []);
}
