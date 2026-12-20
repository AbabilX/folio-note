export type Freshness = "fresh" | "reverted" | "stale";

export interface FreshnessInput {
  agentChanged: boolean;
  matchesBefore: boolean;
  userEdited: boolean;
  newestChangeAt: number;
  turnEndedAt: number | undefined;
}

const CLOCK_SLACK_MS = 5_000;

export function reviewFreshness(input: FreshnessInput): Freshness {
  if (input.agentChanged && input.matchesBefore) return "reverted";
  if (input.turnEndedAt === undefined) return input.userEdited ? "stale" : "fresh";
  return input.newestChangeAt > input.turnEndedAt + CLOCK_SLACK_MS ? "stale" : "fresh";
}

export function freshnessLabel(freshness: Freshness): string {
  if (freshness === "reverted") return "Already reverted";
  if (freshness === "stale") return "Changed since · can't revert from here";
  return "";
}
