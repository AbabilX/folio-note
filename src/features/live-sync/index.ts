import { useLiveSpaces } from "./use-live-spaces";
import { useLiveTree } from "./use-live-tree";
import { useVersionPoller } from "./use-version-poller";

export { AgentChangeBanner } from "./agent-change-banner";
export { ChangedPill } from "./changed-pill";
export { LiveChanges } from "./live-changes-extension";
export { useLiveSyncStore } from "./live-sync-store";
export { useLivePageSync } from "./use-live-page-sync";

export function useLiveSync() {
  useVersionPoller();
  useLiveSpaces();
  useLiveTree();
}
