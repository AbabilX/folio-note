import { useAgentStore } from "../../../stores/agent-store";
import { agentApi } from "./agent-api";
import type { AgentEvent } from "./agent-types";
import { restartSession, updateReply } from "./session-lifecycle";
import { markContinued, summaryOf } from "./slash-commands";

async function continueInFreshSession(replyId: string): Promise<void> {
  const store = useAgentStore.getState();
  const reply = store.thread.messages.find((message) => message.role === "agent" && message.id === replyId);
  if (!reply || reply.role !== "agent") return;
  const summary = summaryOf(reply);
  if (!summary) return;
  updateReply(replyId, (current) => markContinued(current, summary));
  const thread = { ...useAgentStore.getState().thread, session_id: "", updated_at: Date.now() };
  store.setThread(thread);
  await agentApi.saveThread(thread).catch(() => undefined);
  await restartSession();
}

export function continueAfterSummary(replyId: string, onEvent: (event: AgentEvent) => void): (event: AgentEvent) => void {
  return (event) => {
    onEvent(event);
    if (event.type === "turn_ended" && event.end.status === "completed") void continueInFreshSession(replyId);
  };
}
