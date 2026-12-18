import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AccessMode } from "../features/agent-panel/model/agent-types";
import { savedAccessMode } from "../features/agent-panel/model/access-mode";

interface AgentPrefsState {
  agent: string;
  options: Record<string, Record<string, string>>;
  accessMode: AccessMode;
  setAgent: (agent: string) => void;
  setOption: (agent: string, optionId: string, value: string) => void;
  clearOption: (agent: string, optionId: string) => void;
  setAccessMode: (accessMode: AccessMode) => void;
}

function cleanOptions(value: unknown): Record<string, Record<string, string>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, Record<string, string>> = {};
  for (const [agentId, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const cleaned: Record<string, string> = {};
    for (const [key, choice] of Object.entries(entry as Record<string, unknown>)) {
      if (typeof choice === "string") cleaned[key] = choice;
    }
    result[agentId] = cleaned;
  }
  return result;
}

export const useAgentPrefsStore = create<AgentPrefsState>()(
  persist(
    (set, get) => ({
      agent: "claude",
      options: {},
      accessMode: "manual",
      setAgent: (agent) => set({ agent }),
      setOption: (agent, optionId, value) => {
        const current = get().options[agent] ?? {};
        set({ options: { ...get().options, [agent]: { ...current, [optionId]: value } } });
      },
      clearOption: (agent, optionId) => {
        const current = get().options[agent];
        if (!current || !(optionId in current)) return;
        const { [optionId]: _removed, ...rest } = current;
        set({ options: { ...get().options, [agent]: rest } });
      },
      setAccessMode: (accessMode) => set({ accessMode }),
    }),
    {
      name: "folio-agent-prefs",
      merge: (saved, current) => {
        const stored = (saved ?? {}) as Record<string, unknown>;
        return {
          ...current,
          agent: typeof stored.agent === "string" && stored.agent ? stored.agent : current.agent,
          options: cleanOptions(stored.options),
          accessMode: savedAccessMode(stored),
        };
      },
    },
  ),
);
