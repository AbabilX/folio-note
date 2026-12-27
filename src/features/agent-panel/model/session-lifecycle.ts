import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useLiveSyncStore } from "../../live-sync";
import { agentApi } from "./agent-api";
import type { AgentEvent, Rewind, SessionInfo } from "./agent-types";
import { firstOption, nextChoice } from "./options";
import { startingAccessMode } from "./bypass-confirm";
import { applyEvent, markCheckpoint } from "./reducer";
import { rememberThreadMode } from "./thread-mode";
import { isNotesWriteDone } from "./steps";
import type { AgentReply } from "./types";

interface InFlightStart {
  threadId: string;
  agent: string;
  promise: Promise<SessionInfo | null>;
}

let startCounter = 0;
let inFlight: InFlightStart | null = null;
let activeReplyId: string | null = null;
const syncedWriteTools = new Set<string>();

export function updateReply(replyId: string, change: (reply: AgentReply) => AgentReply) {
  const store = useAgentStore.getState();
  const messages = store.thread.messages.map((message) =>
    message.role === "agent" && message.id === replyId ? change(message) : message,
  );
  store.setThread({ ...store.thread, messages });
}

export async function finishTurn() {
  const store = useAgentStore.getState();
  activeReplyId = null;
  syncedWriteTools.clear();
  store.setRunning(false);
  const thread = { ...store.thread, updated_at: Date.now() };
  store.setThread(thread);
  await agentApi.saveThread(thread).catch(() => undefined);
  await store.loadSummaries();
}

function saveSessionId(sessionId: string, agentId?: string) {
  if (!sessionId) return;
  const store = useAgentStore.getState();
  const nextAgent = agentId || store.session?.agent || store.thread.agent || useAgentPrefsStore.getState().agent;
  if (store.thread.session_id === sessionId && store.thread.agent === nextAgent) return;
  const updated = { ...store.thread, agent: nextAgent, session_id: sessionId };
  store.setThread(updated);
  if (updated.messages.length > 0) agentApi.saveThread(updated).catch(() => undefined);
}

function syncModel(session: SessionInfo) {
  const model = firstOption(session, "model")?.current;
  if (!model) return;
  const store = useAgentStore.getState();
  if (store.thread.model !== model) store.setThread({ ...store.thread, model });
}

function applySessionState(session: SessionInfo) {
  const store = useAgentStore.getState();
  store.setSession(session);
  store.setStarting(false);
  store.setExited(null);
  if (!session.needs_sign_in) store.setSetupIssue(null);
  if (session.session_id) saveSessionId(session.session_id, session.agent);
  syncModel(session);
  rememberThreadMode(session.access_mode);
}

function clearSessionState() {
  const store = useAgentStore.getState();
  store.setSession(null);
  store.setSetupIssue(null);
  store.setStarting(false);
  store.setExited(null);
}

export function handleSessionEvent(threadId: string, generation: number, event: AgentEvent) {
  const store = useAgentStore.getState();
  if (generation !== startCounter || store.thread.id !== threadId) return;

  if (event.type === "session_ready" || event.type === "session_updated") return applySessionState(event.session);
  if (event.type === "setup_needed" && !activeReplyId) return store.setSetupIssue(event.issue);
  if (event.type === "session_started") return saveSessionId(event.session_id);

  if (event.type === "tool" && isNotesWriteDone(event.tool) && !syncedWriteTools.has(event.tool.id)) {
    syncedWriteTools.add(event.tool.id);
    useLiveSyncStore.getState().bump();
  }

  if (event.type === "exited") {
    store.setSession(null);
    store.setStarting(false);
    store.setExited(event.reason || "The agent stopped.");
    if (activeReplyId) {
      updateReply(activeReplyId, (reply) => applyEvent(reply, event));
      void finishTurn();
    }
    return;
  }

  if (!activeReplyId) return;
  if (event.type === "checkpoint") {
    const sessionId = useAgentStore.getState().thread.session_id;
    return updateReply(activeReplyId, (reply) => markCheckpoint(reply, sessionId, event.id));
  }
  updateReply(activeReplyId, (reply) => applyEvent(reply, event));
  if (event.type === "turn_ended") void finishTurn();
}

async function applySavedChoices(threadId: string, agentId: string, generation: number, session: SessionInfo) {
  const saved = useAgentPrefsStore.getState().options[agentId] ?? {};
  let current = session;
  const tried = new Set<string>();
  for (let choice = nextChoice(current, saved, tried); choice; choice = nextChoice(current, saved, tried)) {
    tried.add(choice.optionId);
    if (generation !== startCounter || useAgentStore.getState().thread.id !== threadId) return;
    try {
      current = await agentApi.setOption(threadId, choice.optionId, choice.value);
      if (generation !== startCounter || useAgentStore.getState().thread.id !== threadId) return;
      applySessionState(current);
    } catch {
      continue;
    }
  }
}

export function startThreadSession(agentId: string, threadId: string, rewind?: Rewind): Promise<SessionInfo | null> {
  const store = useAgentStore.getState();
  const status = store.agents.find((agent) => agent.id === agentId);
  if (!status || !status.ready || status.signed_in === false) {
    startCounter += 1;
    inFlight = null;
    agentApi.closeSession(threadId).catch(() => undefined);
    clearSessionState();
    return Promise.resolve(null);
  }
  if (!rewind && inFlight && inFlight.threadId === threadId && inFlight.agent === agentId) return inFlight.promise;

  const generation = ++startCounter;
  clearSessionState();
  store.setStarting(true);

  const accessMode = startingAccessMode(store.thread.access_mode, useAgentPrefsStore.getState().accessMode);
  const promise = agentApi
    .startSession(agentId, threadId, accessMode, (event) => handleSessionEvent(threadId, generation, event), rewind)
    .then(async (session) => {
      const current = useAgentStore.getState();
      if (generation !== startCounter || current.thread.id !== threadId) {
        if (current.thread.id !== threadId) agentApi.closeSession(threadId).catch(() => undefined);
        return null;
      }
      applySessionState(session);
      await applySavedChoices(threadId, agentId, generation, session);
      return useAgentStore.getState().session;
    })
    .catch((error) => {
      if (generation === startCounter && useAgentStore.getState().thread.id === threadId) {
        clearSessionState();
        useAgentStore.getState().setExited(String(error));
        // The start may have found out that the sign-in has ended. The chosen agent stays chosen.
        if (agentId === "chatgpt") agentApi.listAgents().then((agents) => useAgentStore.setState({ agents })).catch(() => undefined);
      }
      return null;
    })
    .finally(() => {
      if (inFlight?.promise === promise) inFlight = null;
    });

  inFlight = { threadId, agent: agentId, promise };
  return promise;
}

export async function ensureSession(): Promise<SessionInfo | null> {
  const store = useAgentStore.getState();
  const agentId = useAgentPrefsStore.getState().agent;
  if (store.session && store.session.agent === agentId && !store.exited) return store.session;
  return startThreadSession(agentId, store.thread.id);
}

export function restartSession(): Promise<SessionInfo | null> {
  return startThreadSession(useAgentPrefsStore.getState().agent, useAgentStore.getState().thread.id);
}

export function switchAgent(agentId: string): Promise<SessionInfo | null> {
  const store = useAgentStore.getState();
  if (store.running) return Promise.resolve(store.session);
  useAgentPrefsStore.getState().setAgent(agentId);
  return startThreadSession(agentId, store.thread.id);
}

export function attachTurnChannel(threadId: string, replyId: string): (event: AgentEvent) => void {
  activeReplyId = replyId;
  syncedWriteTools.clear();
  const generation = startCounter;
  return (event) => handleSessionEvent(threadId, generation, event);
}
