import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AgentPrefsState {
  agent: string;
  models: Record<string, string>;
  effort: string;
  allowWrites: boolean;
  setAgent: (agent: string) => void;
  setModel: (agent: string, model: string) => void;
  setEffort: (effort: string) => void;
  setAllowWrites: (allowWrites: boolean) => void;
}

export const useAgentPrefsStore = create<AgentPrefsState>()(
  persist(
    (set, get) => ({
      agent: "claude",
      models: {},
      effort: "medium",
      allowWrites: false,
      setAgent: (agent) => set({ agent }),
      setModel: (agent, model) => set({ models: { ...get().models, [agent]: model } }),
      setEffort: (effort) => set({ effort }),
      setAllowWrites: (allowWrites) => set({ allowWrites }),
    }),
    { name: "cairn-agent-prefs" },
  ),
);
