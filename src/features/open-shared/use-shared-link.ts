import { useLockStore } from "../app-lock/lock-store";
import { sharedLinkIn } from "./model/shared-link";
import { useOpenSharedStore } from "./open-shared-store";
import { useCanOpenShared } from "./use-can-open";

/** The shared note a search box should offer to open for what is typed in it. */
export function useSharedLink(query: string): string | null {
  const canOpen = useCanOpenShared();
  const isUnlocked = useLockStore((state) => state.gate === "open");
  const isFree = useOpenSharedStore((state) => state.step === "closed");
  return canOpen && isUnlocked && isFree ? sharedLinkIn(query) : null;
}

export function openSharedLink(address: string) {
  // The app may have locked since the row was drawn.
  if (useLockStore.getState().gate !== "open") return;
  void useOpenSharedStore.getState().look(address);
}
