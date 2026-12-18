import { create } from "zustand";
import { persist } from "zustand/middleware";
import { pushRecent } from "./model/recent-list";

interface RecentState {
  bySpace: Record<number, number[]>;
  record: (spaceId: number, nodeId: number) => void;
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set, get) => ({
      bySpace: {},
      record: (spaceId, nodeId) => {
        const current = get().bySpace[spaceId] ?? [];
        if (current[0] === nodeId) return;
        set({ bySpace: { ...get().bySpace, [spaceId]: pushRecent(current, nodeId) } });
      },
    }),
    { name: "folio-recent-opens" },
  ),
);
