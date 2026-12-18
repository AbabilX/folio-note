import { create } from "zustand";
import { agentApi } from "../features/agent-panel/model/agent-api";
import type { AgentThread, FoundAgent, ThreadSummary } from "../features/agent-panel/model/types";
import { useToastStore } from "./toast-store";

interface AgentState {
  thread: AgentThread;
  summaries: ThreadSummary[];
  found: FoundAgent[];
  detected: boolean;
  running: boolean;
  wide: boolean;
  setThread: (thread: AgentThread) => void;
  setRunning: (running: boolean) => void;
  detect: () => Promise<FoundAgent[]>;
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

export const useAgentStore = create<AgentState>((set, get) => ({
  thread: blankThread(),
  summaries: [],
  found: [],
  detected: false,
  running: false,
  wide: false,
  setThread: (thread) => set({ thread }),
  setRunning: (running) => set({ running }),
  detect: async () => {
    const found = await agentApi.detect().catch(() => [] as FoundAgent[]);
    set({ found, detected: true });
    return found;
  },
  loadSummaries: async () => {
    const summaries = await agentApi.listThreads().catch(() => [] as ThreadSummary[]);
    set({ summaries });
  },
  newThread: () => {
    if (get().running) return;
    set({ thread: blankThread() });
  },
  openThread: async (id) => {
    if (get().running) return;
    try {
      set({ thread: await agentApi.getThread(id) });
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
    if (get().thread.id === id) set({ thread: blankThread(), running: false });
    await get().loadSummaries();
  },
  toggleWide: () => set({ wide: !get().wide }),
}));
