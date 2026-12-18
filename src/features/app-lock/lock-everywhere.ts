import { emit, listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { useLockStore } from "./lock-store";

const LOCK_EVENT = "folio://lock-now";

export function lockAllWindows(): boolean {
  if (!useLockStore.getState().enabled) return false;
  void emit(LOCK_EVENT);
  return true;
}

export function useLockWhenAnyWindowLocks() {
  useEffect(() => {
    const stop = listen(LOCK_EVENT, () => {
      useLockStore.getState().setEnabled(true);
      useLockStore.getState().lockNow();
    });
    return () => {
      void stop.then((unlisten) => unlisten());
    };
  }, []);
}
