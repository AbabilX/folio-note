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
import { replayPrompt } from "./rewind";
import type { ContextItem, UserMessage } from "./types";
import { chatGptSignInIssue } from "../setup/chatgpt/model/sign-in-issue";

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
    now: new Date(),
  };
}

function attachmentProblem(attachments: PromptAttachment[]): string | null {
  const { session } = useAgentStore.getState();
  if (attachments.length === 0 || !session || session.agent !== useAgentPrefsStore.getState().agent) return null;
  return sendProblem(attachments, session.prompt_support);
}

export function agentBlocked(): boolean {
  const store = useAgentStore.getState();
  if (store.running) return true;
  const status = store.agents.find((agent) => agent.id === useAgentPrefsStore.getState().agent);
  if (status && (!status.ready || status.signed_in === false)) {
    store.setSetupOpen(true);
    return true;
  }
  return false;
}

export function sendMessage(text: string): boolean {
  const store = useAgentStore.getState();
  const trimmed = text.trim();
  const attachments = useAgentAttachmentsStore.getState().items;
  if (store.running || (!trimmed && attachments.length === 0)) return false;
  if (agentBlocked()) return false;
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
  const { pages, autoIds } = useAgentContextStore.getState();
  const context: ContextItem[] = command ? [] : [...autoContextItems(autoIds, useTreeStore.getState().nodes), ...pages];
  if (!command) useAgentContextStore.getState().clear();
  useAgentAttachmentsStore.getState().clear();
  void runTurn({ text: trimmed, attachments, context, command });
  return true;
}

export interface TurnInput {
  text: string;
  attachments: PromptAttachment[];
  context: ContextItem[];
  command: CommandChoice | null;
  replay?: string | null;
  rewindNotice?: boolean;
}

function promptText(ask: string, input: TurnInput, waitingSummary: string | null): string {
  if (input.command?.folio) return SUMMARY_REQUEST;
  if (input.command) return ask;
  const prompt = buildPrompt(ask, input.context, currentWorkspace());
  if (input.replay) return replayPrompt(input.replay, prompt);
  return waitingSummary ? seededPrompt(waitingSummary, prompt) : prompt;
}

function userMessageOf(input: TurnInput): UserMessage {
  const user: UserMessage = { role: "user", id: crypto.randomUUID(), text: input.text, context: input.context };
  if (input.attachments.length > 0) user.attachments = input.attachments.map(attachmentSummary);
  if (input.rewindNotice) user.rewind_notice = true;
  return user;
}

export async function runTurn(input: TurnInput): Promise<void> {
  const { text: trimmed, attachments, command } = input;
  const store = useAgentStore.getState();
  const prefs = useAgentPrefsStore.getState();
  const waitingSummary = input.replay ? null : compactSummary(store.thread.messages);
  const sessionId = !store.thread.agent || store.thread.agent === prefs.agent ? store.thread.session_id : "";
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
    messages: [...store.thread.messages, userMessageOf(input), reply],
  });
  store.setRunning(true);

  const session = await ensureSession();
  const activeThread = useAgentStore.getState().thread;
  const channel = attachTurnChannel(activeThread.id, reply.id);
  const onEvent = command?.folio ? continueAfterSummary(reply.id, channel) : channel;

  if (!session) {
    const issue = await chatGptSignInIssue(prefs.agent);
    if (issue) onEvent({ type: "setup_needed", issue });
    const reason = issue?.message ?? useAgentStore.getState().exited ?? "Could not start the agent.";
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
    await agentApi.sendPrompt(activeThread.id, promptText(ask, input, waitingSummary), toWire(attachments), onEvent);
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
