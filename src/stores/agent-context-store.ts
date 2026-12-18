import { create } from "zustand";

export interface AttachedPage {
  id: number;
  title: string;
  kind?: string;
}

interface AgentContextState {
  pages: AttachedPage[];
  attach: (page: AttachedPage) => void;
  detach: (id: number) => void;
  clear: () => void;
}

export const useAgentContextStore = create<AgentContextState>((set, get) => ({
  pages: [],
  attach: (page) => set({ pages: [...get().pages.filter((item) => item.id !== page.id), page] }),
  detach: (id) => set({ pages: get().pages.filter((item) => item.id !== id) }),
  clear: () => set({ pages: [] }),
}));
