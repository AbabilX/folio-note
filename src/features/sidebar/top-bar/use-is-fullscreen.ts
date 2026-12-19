import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { IS_MAC } from "../../../lib/shortcuts/platform";

const FULLSCREEN_SETTLE_DELAY_MS = 250;

/**
 * Tracks whether the macOS Tauri window is currently in native fullscreen,
 * where the OS hides traffic-light controls and no left inset is needed.
 */
export function useIsFullscreen(): boolean {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!IS_MAC || !isTauri()) return;

    let disposed = false;
    let settleTimer: number | null = null;
    let unlistenResize: (() => void) | null = null;
    const appWindow = getCurrentWindow();

    async function syncFullscreen() {
      try {
        const next = await appWindow.isFullscreen();
        if (!disposed) setIsFullscreen(next);
      } catch (error) {
        console.warn("Failed to read window fullscreen state", error);
      }
    }

    function scheduleSync() {
      void syncFullscreen();
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        void syncFullscreen();
      }, FULLSCREEN_SETTLE_DELAY_MS);
    }

    void syncFullscreen();
    window.addEventListener("resize", scheduleSync);
    window.addEventListener("focus", scheduleSync);

    void appWindow
      .onResized(() => scheduleSync())
      .then((unlisten) => {
        if (disposed) unlisten();
        else unlistenResize = unlisten;
      })
      .catch((error) => {
        console.warn("Failed to subscribe to window resize events", error);
      });

    return () => {
      disposed = true;
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      window.removeEventListener("resize", scheduleSync);
      window.removeEventListener("focus", scheduleSync);
      unlistenResize?.();
    };
  }, []);

  return isFullscreen;
}
