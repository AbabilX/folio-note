import { useEffect } from "react";
import { notes } from "../../lib/api-notes";
import { useLiveSyncStore } from "./live-sync-store";
import { didVersionChange, pollDelay } from "./version-change";

export function useVersionPoller() {
  useEffect(() => {
    let previous: number | null = null;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function check() {
      try {
        const next = await notes.notesVersion();
        if (didVersionChange(previous, next)) useLiveSyncStore.getState().bump();
        previous = next;
      } catch {
        previous = null;
      }
      if (!stopped) timer = setTimeout(check, pollDelay(document.hasFocus()));
    }

    void check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);
}
