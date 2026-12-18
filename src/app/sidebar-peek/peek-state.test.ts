import { describe, expect, test } from "bun:test";
import { ARM_MS, LEAVE_MS, nextPeek } from "./peek-state";

describe("sidebar peek", () => {
  test("the edge arms first, then peeks after a short wait", () => {
    expect(nextPeek("hidden", "enter-edge")).toEqual({ phase: "arming", waitMs: ARM_MS });
    expect(nextPeek("arming", "timer")).toEqual({ phase: "peeking" });
  });

  test("leaving the edge before the wait cancels", () => {
    expect(nextPeek("arming", "leave-edge")).toEqual({ phase: "hidden" });
  });

  test("leaving the sidebar hides it after a grace period", () => {
    expect(nextPeek("peeking", "leave-sidebar")).toEqual({ phase: "leaving", waitMs: LEAVE_MS });
    expect(nextPeek("leaving", "timer")).toEqual({ phase: "hidden" });
  });

  test("coming back during the grace keeps it", () => {
    expect(nextPeek("leaving", "enter-sidebar")).toEqual({ phase: "peeking" });
    expect(nextPeek("leaving", "enter-edge")).toEqual({ phase: "peeking" });
  });

  test("escape and pinning always hide the peek", () => {
    for (const phase of ["arming", "peeking", "leaving"] as const) {
      expect(nextPeek(phase, "escape")).toEqual({ phase: "hidden" });
      expect(nextPeek(phase, "pin")).toEqual({ phase: "hidden" });
    }
  });

  test("stray events change nothing", () => {
    expect(nextPeek("hidden", "timer")).toEqual({ phase: "hidden" });
    expect(nextPeek("hidden", "leave-sidebar")).toEqual({ phase: "hidden" });
    expect(nextPeek("peeking", "enter-edge")).toEqual({ phase: "peeking" });
  });
});
