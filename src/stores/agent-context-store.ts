import { create } from "zustand";
import { contextKey } from "../features/agent-panel/model/selection-context";

export interface AttachedPage {
  id: number;
  title: string;
  kind?: string;
  excerpt?: string;
  key?: string;
}

interface AgentContextState {
  pages: AttachedPage[];
  focusTick: number;
  attach: (page: AttachedPage) => void;
  detach: (target: string | number) => void;
  clear: () => void;
  requestFocus: () => void;
}

export const useAgentContextStore = create<AgentContextState>((set, get) => ({
  pages: [],
  focusTick: 0,
  attach: (page) => {
    const key = contextKey(page);
    const entry: AttachedPage = { ...page, key };
    set({ pages: [...get().pages.filter((item) => contextKey(item) !== key), entry] });
  },
  detach: (target) =>
    set({
      pages: get().pages.filter((item) =>
        typeof target === "number" ? item.id !== target : contextKey(item) !== target,
      ),
    }),
  clear: () => set({ pages: [] }),
  requestFocus: () => set({ focusTick: get().focusTick + 1 }),
}));
