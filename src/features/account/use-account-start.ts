import { isTauri } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { useAccountStore } from "./account-store";

/** At app start: who is signed in, and whether that still stands. Signed out, nothing is asked. */
export function useAccountStart() {
  useEffect(() => {
    if (isTauri()) void useAccountStore.getState().start().catch(() => undefined);
  }, []);
}
