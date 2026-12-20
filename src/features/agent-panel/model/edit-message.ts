import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useToastStore } from "../../../stores/toast-store";
import { agentApi } from "./agent-api";
import type { Rewind } from "./agent-types";
import { removedChangedNotes, rewindPlan, transcriptOf } from "./rewind";
import { agentBlocked, runTurn } from "./send-message";
import { startThreadSession } from "./session-lifecycle";
import { commandOf, commandsFor } from "./slash-commands";
import type { AgentThread, ContextItem, ThreadMessage } from "./types";

const REWIND_FAILED = "Could not restart the agent from that message. Your thread is unchanged.";

function showKept(original: AgentThread, kept: ThreadMessage[], rewind: Rewind) {
  const sessionId = rewind.type === "fresh" ? "" : original.session_id;
  useAgentStore.getState().setThread({ ...original, messages: kept, session_id: sessionId });
}

async function restartAt(original: AgentThread, kept: ThreadMessage[], rewind: Rewind, agentId: string) {
  showKept(original, kept, rewind);
  const session = await startThreadSession(agentId, original.id, rewind);
  if (session || rewind.type === "fresh") return { session, replayed: false };
  showKept(original, kept, { type: "fresh" });
  return { session: await startThreadSession(agentId, original.id, { type: "fresh" }), replayed: true };
}

export async function resendEdited(userId: string, text: string, context: ContextItem[]): Promise<boolean> {
  const store = useAgentStore.getState();
  const trimmed = text.trim();
  if (!trimmed || agentBlocked()) return false;
  const agentId = useAgentPrefsStore.getState().agent;
  const original = store.thread;
  const transport = store.agents.find((agent) => agent.id === agentId)?.transport ?? "acp";
  const plan = rewindPlan(original.messages, userId, { transport, sameAgent: !original.agent || original.agent === agentId });
  if (!plan) return false;
  const command = commandOf(trimmed, commandsFor(store.session));
  if (command?.folio && plan.kept.length === 0) {
    useToastStore.getState().show("Nothing to compact yet.");
    return false;
  }

  store.setRunning(true);
  const { session, replayed } = await restartAt(original, plan.kept, plan.rewind, agentId);
  useAgentStore.getState().setRunning(false);
  if (!session) {
    useAgentStore.getState().setThread(original);
    useToastStore.getState().show(REWIND_FAILED);
    return false;
  }
  const kept = useAgentStore.getState().thread;
  if (kept.messages.length > 0) await agentApi.saveThread(kept).catch(() => undefined);
  void runTurn({
    text: trimmed,
    attachments: [],
    context: command ? [] : context,
    command,
    replay: plan.replay || replayed ? transcriptOf(plan.kept) : null,
    rewindNotice: removedChangedNotes(original.messages, userId),
  });
  return true;
}
