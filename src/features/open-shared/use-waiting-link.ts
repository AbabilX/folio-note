import { isTauri } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { useSpacesStore } from "../../stores/spaces-store";
import { useLockStore } from "../app-lock/lock-store";
import { useProfileStore } from "../profile/profile-store";
import { openApi } from "./model/open-api";
import { useOpenSharedStore } from "./open-shared-store";

const LOOK_AGAIN_MS = 1000;

const isWelcomeOpen = () => !useProfileStore.getState().loaded || document.querySelector(".welcome-dialog, .onboarding") !== null;

/** Whether a shared note may be shown now. Until then its link waits in Rust. */
export function canShowShared(): boolean {
  const isFree = useOpenSharedStore.getState().step === "closed";
  return isFree && useLockStore.getState().gate === "open" && useSpacesStore.getState().activeSpaceId !== null && !isWelcomeOpen();
}

/** Takes the link that Folio Note was opened with, as soon as it can be shown. */
export function useWaitingLink() {
  useEffect(() => {
    if (!isTauri()) return;
    let timer: number | undefined;

    async function takeOrWait() {
      window.clearTimeout(timer);
      if (!canShowShared()) {
        timer = window.setTimeout(takeOrWait, LOOK_AGAIN_MS);
        return;
      }
      const link = await openApi.takeLink().catch(() => null);
      if (link) await useOpenSharedStore.getState().look(link);
    }

    // One look at the start, for a link that started the app.
    void takeOrWait();
    const listening = openApi.onArrived(() => void takeOrWait());
    return () => {
      window.clearTimeout(timer);
      void listening.then((stop) => stop());
    };
  }, []);
}
