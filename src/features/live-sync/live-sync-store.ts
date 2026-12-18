import { create } from "zustand";

interface LiveSyncState {
  tick: number;
  conflicts: Record<number, string>;
  bump: () => void;
  setConflict: (pageId: number, content: string) => void;
  clearConflict: (pageId: number) => void;
}

export const useLiveSyncStore = create<LiveSyncState>((set, get) => ({
  tick: 0,
  conflicts: {},
  bump: () => set({ tick: get().tick + 1 }),
  setConflict: (pageId, content) => set({ conflicts: { ...get().conflicts, [pageId]: content } }),
  clearConflict: (pageId) => {
    if (!(pageId in get().conflicts)) return;
    const { [pageId]: _removed, ...rest } = get().conflicts;
    set({ conflicts: rest });
  },
}));
