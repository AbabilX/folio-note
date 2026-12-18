import { isTauri } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { useToastStore } from "../../stores/toast-store";
import { useUpdateSettingsStore } from "./update-settings-store";
import { useUpdateStore } from "./update-store";

export function useAutoUpdateCheck() {
  useEffect(() => {
    if (!isTauri() || !useUpdateSettingsStore.getState().checkAutomatically) return;
    useUpdateStore
      .getState()
      .check(true)
      .then((update) => {
        if (update) useToastStore.getState().show(`Folio Note ${update.version} is available. Open Settings → About to update.`);
      });
  }, []);
}
