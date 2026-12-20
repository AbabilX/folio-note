import { describe, expect, test } from "bun:test";
import { reconcileMode } from "./reconcile";

describe("Claude Code never changes Folio Note's mode by itself", () => {
  test("a silent switch back to auto after leaving plan is undone", () => {
    expect(reconcileMode("manual", "auto")).toEqual({ reassert: "manual" });
    expect(reconcileMode("accept_edits", "bypass")).toEqual({ reassert: "accept_edits" });
  });

  test("moving into plan (stricter) is adopted", () => {
    expect(reconcileMode("auto", "plan")).toEqual({ adopt: "plan" });
  });

  test("leaving plan without the user's click is undone", () => {
    expect(reconcileMode("plan", "auto")).toEqual({ reassert: "plan" });
    expect(reconcileMode("plan", "manual")).toEqual({ reassert: "plan" });
  });

  test("nothing to do when they agree, when unknown, or auto reported as default", () => {
    expect(reconcileMode("manual", "manual")).toBeNull();
    expect(reconcileMode("manual", undefined)).toBeNull();
    expect(reconcileMode("auto", "manual")).toBeNull();
  });
});
