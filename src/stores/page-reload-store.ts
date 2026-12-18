import { create } from "zustand";

interface PageReloadState {
  revisions: Record<number, number>;
  reload: (pageId: number) => void;
}

export const usePageReloadStore = create<PageReloadState>((set, get) => ({
  revisions: {},
  reload: (pageId) => set({ revisions: { ...get().revisions, [pageId]: (get().revisions[pageId] ?? 0) + 1 } }),
}));
