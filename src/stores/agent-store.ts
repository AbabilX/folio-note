import { create } from "zustand";
import { agentApi } from "../features/agent-panel/model/agent-api";
import type { AgentStatus, SessionInfo, SetupIssue } from "../features/agent-panel/model/agent-types";
import { normalizeMessages } from "../features/agent-panel/model/legacy";
import { canStartNewThread } from "../features/agent-panel/header/new-thread-rule";
import { pickAgent } from "../features/agent-panel/model/setup";
import type { AgentThread, ThreadSummary } from "../features/agent-panel/model/types";
import { useAgentPrefsStore } from "./agent-prefs-store";
import { useToastStore } from "./toast-store";

export type InstallPhase = "idle" | "installing" | "done" | "error";

export interface InstallProgress {
  phase: InstallPhase;
  error?: string;
}

interface AgentState {
  thread: AgentThread;
  summaries: ThreadSummary[];
  agents: AgentStatus[];
  loaded: boolean;
  session: SessionInfo | null;
  setupIssue: SetupIssue | null;
  starting: boolean;
  exited: string | null;
  running: boolean;
  wide: boolean;
  setupOpen: boolean;
  installState: Record<string, InstallProgress>;
  setThread: (thread: AgentThread) => void;
  setSession: (session: SessionInfo | null) => void;
  setSetupIssue: (issue: SetupIssue | null) => void;
  setStarting: (starting: boolean) => void;
  setExited: (exited: string | null) => void;
  setRunning: (running: boolean) => void;
  setSetupOpen: (open: boolean) => void;
  setInstallProgress: (agentId: string, progress: InstallProgress) => void;
  clearInstallProgress: (agentId?: string) => void;
  loadAgents: () => Promise<AgentStatus[]>;
  loadSummaries: () => Promise<void>;
  newThread: () => void;
  openThread: (id: string) => Promise<void>;
  rename: (title: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  toggleWide: () => void;
}

export function blankThread(): AgentThread {
  return { id: crypto.randomUUID(), title: "New thread", agent: "", model: "", session_id: "", updated_at: 0, messages: [] };
}

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

function closePrevious(threadId: string) {
  agentApi.closeSession(threadId).catch(() => undefined);
}

export const useAgentStore = create<AgentState>((set, get) => ({
  thread: blankThread(),
  summaries: [],
  agents: [],
  loaded: false,
  session: null,
  setupIssue: null,
  starting: false,
  exited: null,
  running: false,
  wide: false,
  setupOpen: false,
  installState: {},
  setThread: (thread) => set({ thread }),
  setSession: (session) => set({ session }),
  setSetupIssue: (setupIssue) => set({ setupIssue }),
  setStarting: (starting) => set({ starting }),
  setExited: (exited) => set({ exited }),
  setRunning: (running) => set({ running }),
  setSetupOpen: (setupOpen) => set({ setupOpen }),
  setInstallProgress: (agentId, progress) =>
    set((state) => ({ installState: { ...state.installState, [agentId]: progress } })),
  clearInstallProgress: (agentId) =>
    set((state) => {
      if (!agentId) return { installState: {} };
      const next = { ...state.installState };
      delete next[agentId];
      return { installState: next };
    }),
  loadAgents: async () => {
    const agents = await agentApi.listAgents().catch(() => [] as AgentStatus[]);
    const prefs = useAgentPrefsStore.getState();
    const chosen = pickAgent(agents, prefs.agent);
    if (chosen !== prefs.agent) prefs.setAgent(chosen);
    set({ agents, loaded: true });
    return agents;
  },
  loadSummaries: async () => {
    const summaries = await agentApi.listThreads().catch(() => [] as ThreadSummary[]);
    set({ summaries });
  },
  newThread: () => {
    const current = get();
    if (!canStartNewThread({ running: current.running, messageCount: current.thread.messages.length })) return;
    closePrevious(current.thread.id);
    set({ thread: blankThread(), session: null, setupIssue: null, starting: false, exited: null });
  },
  openThread: async (id) => {
    const current = get();
    if (current.running) return;
    try {
      const loaded = await agentApi.getThread(id);
      const thread: AgentThread = { ...loaded, messages: normalizeMessages(loaded.messages) };
      if (current.thread.id !== id) closePrevious(current.thread.id);
      if (thread.agent && current.agents.some((agent) => agent.id === thread.agent)) {
        useAgentPrefsStore.getState().setAgent(thread.agent);
      }
      set({ thread, session: null, setupIssue: null, starting: false, exited: null });
    } catch (error) {
      report(error);
    }
  },
  rename: async (title) => {
    const thread = { ...get().thread, title: title.trim() || get().thread.title };
    set({ thread });
    if (thread.messages.length === 0) return;
    await agentApi.saveThread(thread).catch(report);
    await get().loadSummaries();
  },
  remove: async (id) => {
    await agentApi.deleteThread(id).catch(report);
    if (get().thread.id === id) {
      set({ thread: blankThread(), session: null, setupIssue: null, starting: false, exited: null, running: false });
    }
    await get().loadSummaries();
  },
  toggleWide: () => set({ wide: !get().wide }),
}));
