import { create } from "zustand";
import { persist } from "zustand/middleware";
import { modelFor } from "../features/agent-panel/model/agents";
import { DEFAULT_EFFORT, effortKey } from "../features/agent-panel/model/effort";

interface AgentPrefsState {
  agent: string;
  models: Record<string, string>;
  effort: string;
  efforts: Record<string, string>;
  allowWrites: boolean;
  setAgent: (agent: string) => void;
  setModel: (agent: string, model: string) => void;
  selectModel: (agent: string, model: string) => void;
  setModelEffort: (agent: string, model: string, effort: string) => void;
  setEffort: (effort: string) => void;
  setAllowWrites: (allowWrites: boolean) => void;
}

export const useAgentPrefsStore = create<AgentPrefsState>()(
  persist(
    (set, get) => ({
      agent: "claude",
      models: {},
      effort: DEFAULT_EFFORT,
      efforts: {},
      allowWrites: false,
      setAgent: (agent) => set({ agent }),
      setModel: (agent, model) => set({ models: { ...get().models, [agent]: model } }),
      selectModel: (agent, model) =>
        set({
          agent,
          models: { ...get().models, [agent]: model },
          effort: get().efforts[effortKey(agent, model)] ?? DEFAULT_EFFORT,
        }),
      setModelEffort: (agent, model, effort) => {
        const state = get();
        const isActive = state.agent === agent && modelFor(agent, state.models) === model;
        set({
          efforts: { ...state.efforts, [effortKey(agent, model)]: effort },
          effort: isActive ? effort : state.effort,
        });
      },
      setEffort: (effort) => set({ effort }),
      setAllowWrites: (allowWrites) => set({ allowWrites }),
    }),
    { name: "cairn-agent-prefs" },
  ),
);
