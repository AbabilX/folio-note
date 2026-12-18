import { useAgentStore } from "../../../stores/agent-store";
import { agentApi } from "./agent-api";
import type { AccessMode } from "./agent-types";

export function rememberThreadMode(mode: AccessMode): void {
  const store = useAgentStore.getState();
  if (store.thread.access_mode === mode) return;
  const thread = { ...store.thread, access_mode: mode };
  store.setThread(thread);
  if (thread.messages.length > 0) agentApi.saveThread(thread).catch(() => undefined);
}
