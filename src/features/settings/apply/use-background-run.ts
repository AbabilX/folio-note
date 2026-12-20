import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { useSettingsStore } from "../../../stores/settings-store";

export function useBackgroundRunSync() {
  const keepRunning = useSettingsStore((state) => state.keepRunningInBackground);

  useEffect(() => {
    if (!isTauri()) return;
    void invoke("set_background_run", { enabled: keepRunning }).catch(() => undefined);
  }, [keepRunning]);
}
