import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addReviewed, cleanReviewed, type ReviewedMap } from "../features/agent-panel/review/review-state";

const KEPT_REPLIES = 100;

interface AgentReviewState {
  reviewed: ReviewedMap;
  markReviewed: (replyId: string, nodeIds: number[]) => void;
}

export const useAgentReviewStore = create<AgentReviewState>()(
  persist(
    (set, get) => ({
      reviewed: {},
      markReviewed: (replyId, nodeIds) => set({ reviewed: addReviewed(get().reviewed, replyId, nodeIds, KEPT_REPLIES) }),
    }),
    {
      name: "folio-agent-review",
      merge: (saved, current) => ({
        ...current,
        reviewed: cleanReviewed((saved as { reviewed?: unknown } | undefined)?.reviewed),
      }),
    },
  ),
);
