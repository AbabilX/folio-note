import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addReviewed, cleanReviewed, type ReviewedMap } from "../features/agent-panel/review/review-state";

const KEPT_REPLIES = 100;

export type ReviewOutcome = "kept" | "reverted";

interface AgentReviewState {
  reviewed: ReviewedMap;
  reverted: ReviewedMap;
  markReviewed: (replyId: string, nodeIds: number[], outcome?: ReviewOutcome) => void;
}

export const useAgentReviewStore = create<AgentReviewState>()(
  persist(
    (set, get) => ({
      reviewed: {},
      reverted: {},
      markReviewed: (replyId, nodeIds, outcome = "kept") => {
        const state = get();
        set({
          reviewed: addReviewed(state.reviewed, replyId, nodeIds, KEPT_REPLIES),
          reverted: outcome === "reverted" ? addReviewed(state.reverted, replyId, nodeIds, KEPT_REPLIES) : state.reverted,
        });
      },
    }),
    {
      name: "folio-agent-review",
      merge: (saved, current) => {
        const stored = saved as { reviewed?: unknown; reverted?: unknown } | undefined;
        return { ...current, reviewed: cleanReviewed(stored?.reviewed), reverted: cleanReviewed(stored?.reverted) };
      },
    },
  ),
);
