import { create } from "zustand";

interface HistoryState {
  pageId: number | null;
  open: (pageId: number) => void;
  close: () => void;
}

export const useHistoryStore = create<HistoryState>((set) => ({
  pageId: null,
  open: (pageId) => set({ pageId }),
  close: () => set({ pageId: null }),
}));
