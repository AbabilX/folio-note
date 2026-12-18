import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";

export function useAutostart() {
  const [enabled, setEnabled] = useState(false);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!isTauri()) return;
    isEnabled()
      .then((value) => {
        setEnabled(value);
        setAvailable(true);
      })
      .catch(() => setAvailable(false));
  }, []);

  async function change(next: boolean) {
    try {
      await (next ? enable() : disable());
    } finally {
      setEnabled(await isEnabled().catch(() => enabled));
    }
  }

  return { enabled, available, change };
}
