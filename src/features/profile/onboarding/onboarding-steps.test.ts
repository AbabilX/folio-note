import { describe, expect, test } from "bun:test";
import { ONBOARDING_STEPS, nextStep, showsFollowUpStep } from "./onboarding-steps";

describe("onboarding step order", () => {
  test("welcome, then connect agents, then the quick note shortcut", () => {
    expect(ONBOARDING_STEPS).toEqual(["welcome", "agents", "shortcut"]);
  });

  test("each step leads to the next one and the last one finishes", () => {
    expect(nextStep("welcome")).toBe("agents");
    expect(nextStep("agents")).toBe("shortcut");
    expect(nextStep("shortcut")).toBe("done");
    expect(nextStep("done")).toBe("done");
  });

  test("only the steps after the welcome form are follow-up screens", () => {
    expect(showsFollowUpStep("welcome")).toBe(false);
    expect(showsFollowUpStep("agents")).toBe(true);
    expect(showsFollowUpStep("shortcut")).toBe(true);
    expect(showsFollowUpStep("done")).toBe(false);
  });
});
