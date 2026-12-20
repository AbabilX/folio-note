import { describe, expect, test } from "bun:test";
import { freshnessLabel, reviewFreshness } from "./review-freshness";

const base = { agentChanged: true, matchesBefore: false, userEdited: false, newestChangeAt: 1_000, turnEndedAt: 2_000 as number | undefined };

describe("reviewFreshness", () => {
  test("a page that already looks like before the agent is already reverted", () => {
    expect(reviewFreshness({ ...base, matchesBefore: true })).toBe("reverted");
  });

  test("a later agent turn changed the page again, so this one is stale", () => {
    expect(reviewFreshness({ ...base, newestChangeAt: 9_000 })).toBe("stale");
  });

  test("an old reply without an end time is stale once the page changed after the agent", () => {
    expect(reviewFreshness({ ...base, turnEndedAt: undefined, userEdited: true })).toBe("stale");
    expect(reviewFreshness({ ...base, turnEndedAt: undefined, userEdited: false })).toBe("fresh");
  });

  test("a recent turn stays revertable, even with later user edits (the warning handles those)", () => {
    expect(reviewFreshness(base)).toBe("fresh");
    expect(reviewFreshness({ ...base, userEdited: true })).toBe("fresh");
  });

  test("labels explain why Revert is gone", () => {
    expect(freshnessLabel("reverted")).toBe("Already reverted");
    expect(freshnessLabel("stale")).toBe("Changed since · can't revert from here");
    expect(freshnessLabel("fresh")).toBe("");
  });
});
