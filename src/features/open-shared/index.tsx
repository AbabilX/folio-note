import { useLockStore } from "../app-lock/lock-store";
import { OpenSharedDialog } from "./open-shared-dialog";
import { useOpenSharedStore } from "./open-shared-store";
import { useWaitingLink } from "./use-waiting-link";

export { SharedLinkRow } from "./shared-link-row";

/** Mounted once, in the main window. */
export function OpenSharedLayer() {
  const isOpen = useOpenSharedStore((state) => state.step !== "closed");
  const isLocked = useLockStore((state) => state.gate !== "open");
  useWaitingLink();
  return isOpen && !isLocked ? <OpenSharedDialog /> : null;
}
