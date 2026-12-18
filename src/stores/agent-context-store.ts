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
  autoIds: number[];
  dismissedAutoIds: number[];
  attach: (page: AttachedPage) => void;
  detach: (target: string | number) => void;
  clear: () => void;
  requestFocus: () => void;
  setAutoIds: (ids: number[]) => void;
  dismissAuto: (id: number) => void;
  resetAuto: () => void;
}

export const useAgentContextStore = create<AgentContextState>((set, get) => ({
  pages: [],
  focusTick: 0,
  autoIds: [],
  dismissedAutoIds: [],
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
  setAutoIds: (ids) => set({ autoIds: ids }),
  dismissAuto: (id) =>
    set({
      autoIds: get().autoIds.filter((item) => item !== id),
      dismissedAutoIds: [...get().dismissedAutoIds.filter((item) => item !== id), id],
    }),
  resetAuto: () => set({ autoIds: [], dismissedAutoIds: [] }),
}));
