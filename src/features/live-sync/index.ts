import { useLiveTree } from "./use-live-tree";
import { useVersionPoller } from "./use-version-poller";

export { AgentChangeBanner } from "./agent-change-banner";
export { useLiveSyncStore } from "./live-sync-store";
export { useLivePageSync } from "./use-live-page-sync";

export function useLiveSync() {
  useVersionPoller();
  useLiveTree();
}
