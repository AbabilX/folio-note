import { isTauri } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { useLockStore } from "../app-lock/lock-store";
import { ShareDialog } from "./panel/share-dialog";
import { useShareStore } from "./share-store";

export { useShareStore } from "./share-store";

/** Mounted once in each window with pages. */
export function ShareLayer() {
  const isOpen = useShareStore((state) => state.node !== null);
  const isLocked = useLockStore((state) => state.gate !== "open");

  useEffect(() => {
    if (isTauri()) void useShareStore.getState().loadAvailable().catch(() => undefined);
  }, []);

  // A locked app shares nothing: this stops what is on its way too.
  useEffect(() => {
    if (isLocked) useShareStore.getState().close();
  }, [isLocked]);

  return isOpen && !isLocked ? <ShareDialog /> : null;
}
