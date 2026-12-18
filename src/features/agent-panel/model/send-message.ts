import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { usePageReloadStore } from "../../../stores/page-reload-store";
import { useTreeStore } from "../../../stores/tree-store";
import { agentApi } from "./agent-api";
import { modelFor } from "./agents";
import { buildPrompt, threadTitle } from "./prompt";
import { applyEvent, emptyReply } from "./reducer";
import { WRITE_STEPS, stepPageId } from "./steps";
import type { AgentEvent, AgentKind, AgentReply, ContextItem, ThreadMessage } from "./types";

function updateReply(replyId: string, change: (reply: AgentReply) => AgentReply) {
  const store = useAgentStore.getState();
  const messages = store.thread.messages.map((message) =>
    message.role === "agent" && message.id === replyId ? change(message) : message,
  );
  store.setThread({ ...store.thread, messages });
}

function findStep(replyId: string, stepId: string) {
  const reply = useAgentStore.getState().thread.messages.find((message) => message.id === replyId);
  if (reply?.role !== "agent") return undefined;
  return reply.parts.find((part) => part.type === "tool" && part.id === stepId);
}

function refreshAfterWrite(replyId: string, event: AgentEvent) {
  if (event.kind !== "tool_result" || event.is_error) return;
  const step = findStep(replyId, event.id);
  if (step?.type !== "tool" || !WRITE_STEPS.includes(step.name)) return;
  const tree = useTreeStore.getState();
  if (tree.spaceId !== null) tree.load(tree.spaceId).catch(() => undefined);
  const pageId = stepPageId(step.input);
  if (pageId !== null) usePageReloadStore.getState().reload(pageId);
}

async function finishRun() {
  const store = useAgentStore.getState();
  store.setRunning(false);
  const thread = { ...store.thread, updated_at: Date.now() };
  store.setThread(thread);
  await agentApi.saveThread(thread).catch(() => undefined);
  await store.loadSummaries();
}

function onEvent(replyId: string, event: AgentEvent) {
  const store = useAgentStore.getState();
  if ((event.kind === "started" || event.kind === "done") && event.session_id) {
    store.setThread({ ...store.thread, session_id: event.session_id });
  }
  refreshAfterWrite(replyId, event);
  updateReply(replyId, (reply) => applyEvent(reply, event));
  if (event.kind === "done") void finishRun();
}

export async function sendMessage(text: string) {
  const store = useAgentStore.getState();
  const prefs = useAgentPrefsStore.getState();
  if (store.running || !text.trim()) return;
  const context: ContextItem[] = useAgentContextStore.getState().pages;
  const sessionId = store.thread.agent === prefs.agent ? store.thread.session_id : "";
  const user: ThreadMessage = { role: "user", id: crypto.randomUUID(), text: text.trim(), context };
  const reply = emptyReply(crypto.randomUUID());
  const model = modelFor(prefs.agent, prefs.models);
  const first = store.thread.messages.length === 0;
  store.setThread({
    ...store.thread,
    title: first ? threadTitle(text) : store.thread.title,
    agent: prefs.agent,
    model,
    session_id: sessionId,
    messages: [...store.thread.messages, user, reply],
  });
  store.setRunning(true);
  useAgentContextStore.getState().clear();
  const request = {
    threadId: store.thread.id,
    agent: prefs.agent as AgentKind,
    prompt: buildPrompt(text, context),
    model,
    effort: prefs.effort,
    allowWrites: prefs.allowWrites,
    sessionId,
  };
  try {
    await agentApi.run(request, (event) => onEvent(reply.id, event));
  } catch (error) {
    onEvent(reply.id, { kind: "error", message: String(error) });
    onEvent(reply.id, { kind: "done", seconds: 0, steps: 0, session_id: "", stopped: false });
  }
}

export function stopRun() {
  const { thread, running } = useAgentStore.getState();
  if (running) agentApi.stop(thread.id).catch(() => undefined);
}
