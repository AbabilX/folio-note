import { useAgentAttachmentsStore } from "../../../stores/agent-attachments-store";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useProfileStore } from "../../profile/profile-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { agentApi } from "./agent-api";
import { ATTACHMENTS_ONLY_ASK, attachmentSummary, sendProblem, toWire, type PromptAttachment } from "./attachments";
import { autoContextItems } from "./auto-mentions";
import { continueAfterSummary } from "./compact-thread";
import { firstOption } from "./options";
import { buildPrompt, threadTitle, type WorkspaceContext } from "./prompt";
import { answerPermission, emptyReply } from "./reducer";
import { attachTurnChannel, ensureSession, updateReply } from "./session-lifecycle";
import { type CommandChoice, SUMMARY_REQUEST, commandOf, commandsFor, compactSummary, seededPrompt } from "./slash-commands";
import type { ContextItem, ThreadMessage } from "./types";

function currentWorkspace(): WorkspaceContext | null {
  const { activeSpaceId, spaces } = useSpacesStore.getState();
  if (activeSpaceId === null) return null;
  const space = spaces.find((item) => item.id === activeSpaceId);
  const { selectedId, nodes } = useTreeStore.getState();
  const open = selectedId !== null ? nodes.find((node) => node.id === selectedId) : null;
  return {
    spaceId: activeSpaceId,
    spaceName: space?.name ?? "",
    openNode: open ? { id: open.id, kind: open.kind, title: open.title } : null,
    userName: useProfileStore.getState().profile?.name,
  };
}

function attachmentProblem(attachments: PromptAttachment[]): string | null {
  const { session } = useAgentStore.getState();
  if (attachments.length === 0 || !session || session.agent !== useAgentPrefsStore.getState().agent) return null;
  return sendProblem(attachments, session.prompt_support);
}

export function sendMessage(text: string): boolean {
  const store = useAgentStore.getState();
  const prefs = useAgentPrefsStore.getState();
  const trimmed = text.trim();
  const attachments = useAgentAttachmentsStore.getState().items;
  if (store.running || (!trimmed && attachments.length === 0)) return false;

  const status = store.agents.find((agent) => agent.id === prefs.agent);
  if (status && (!status.ready || status.signed_in === false)) {
    store.setSetupOpen(true);
    return false;
  }
  const problem = attachmentProblem(attachments);
  if (problem) {
    useToastStore.getState().show(problem);
    return false;
  }
  const command = commandOf(trimmed, commandsFor(store.session));
  if (command?.folio && store.thread.messages.length === 0) {
    useToastStore.getState().show("Nothing to compact yet.");
    return false;
  }
  void runTurn(trimmed, attachments, command);
  return true;
}

function promptText(ask: string, context: ContextItem[], command: CommandChoice | null, waitingSummary: string | null): string {
  if (command?.folio) return SUMMARY_REQUEST;
  if (command) return ask;
  const prompt = buildPrompt(ask, context, currentWorkspace());
  return waitingSummary ? seededPrompt(waitingSummary, prompt) : prompt;
}

async function runTurn(trimmed: string, attachments: PromptAttachment[], command: CommandChoice | null): Promise<void> {
  const store = useAgentStore.getState();
  const prefs = useAgentPrefsStore.getState();
  const { pages, autoIds } = useAgentContextStore.getState();
  const context: ContextItem[] = command ? [] : [...autoContextItems(autoIds, useTreeStore.getState().nodes), ...pages];
  const waitingSummary = compactSummary(store.thread.messages);
  const sessionId = !store.thread.agent || store.thread.agent === prefs.agent ? store.thread.session_id : "";
  const user: ThreadMessage = { role: "user", id: crypto.randomUUID(), text: trimmed, context };
  if (attachments.length > 0) user.attachments = attachments.map(attachmentSummary);
  const reply = emptyReply(crypto.randomUUID());
  const first = store.thread.messages.length === 0;
  const model = firstOption(store.session, "model")?.current ?? store.thread.model;
  const ask = trimmed || ATTACHMENTS_ONLY_ASK;

  store.setThread({
    ...store.thread,
    title: first ? threadTitle(trimmed || attachments[0].name) : store.thread.title,
    agent: prefs.agent,
    model,
    session_id: sessionId,
    messages: [...store.thread.messages, user, reply],
  });
  store.setRunning(true);
  if (!command) useAgentContextStore.getState().clear();
  useAgentAttachmentsStore.getState().clear();

  const session = await ensureSession();
  const activeThread = useAgentStore.getState().thread;
  const channel = attachTurnChannel(activeThread.id, reply.id);
  const onEvent = command?.folio ? continueAfterSummary(reply.id, channel) : channel;

  if (!session) {
    const reason = useAgentStore.getState().exited ?? "Could not start the agent.";
    onEvent({ type: "turn_ended", end: { status: "failed", message: reason, seconds: 0, steps: 0 } });
    return;
  }

  if (session.needs_sign_in) {
    onEvent({
      type: "setup_needed",
      issue: { kind: "sign_in", message: "Sign in before sending a message." },
    });
    onEvent({ type: "turn_ended", end: { status: "failed", seconds: 0, steps: 0 } });
    return;
  }

  try {
    await agentApi.sendPrompt(activeThread.id, promptText(ask, context, command, waitingSummary), toWire(attachments), onEvent);
  } catch (error) {
    onEvent({ type: "turn_ended", end: { status: "failed", message: String(error), seconds: 0, steps: 0 } });
  }
}

export function cancelTurn(): void {
  const { thread, running } = useAgentStore.getState();
  if (!running) return;
  agentApi.cancel(thread.id).catch((error) => useToastStore.getState().show(String(error)));
}

export async function answerToolPermission(replyId: string, requestId: string, optionId: string): Promise<boolean> {
  const { thread } = useAgentStore.getState();
  try {
    await agentApi.respondPermission(thread.id, requestId, optionId);
    updateReply(replyId, (reply) => answerPermission(reply, requestId, optionId));
    return true;
  } catch (error) {
    useToastStore.getState().show(String(error));
    return false;
  }
}
