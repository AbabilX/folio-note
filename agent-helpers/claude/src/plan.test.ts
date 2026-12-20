import { describe, expect, test } from "bun:test";
import { KEEP_PLANNING, approvedMode, planOptions } from "./plan";

describe("approving a plan", () => {
  test("offers the mode the user had before Plan first", () => {
    const ids = planOptions("accept_edits").map((option) => option.id);
    expect(ids).toEqual(["approve:accept_edits", "approve:manual", "approve:auto", KEEP_PLANNING]);
  });

  test("never offers or defaults to bypass; a bypass start falls back to manual", () => {
    const ids = planOptions("bypass").map((option) => option.id);
    expect(ids[0]).toBe("approve:manual");
    expect(ids.some((id) => id.includes("bypass"))).toBe(false);
    expect(planOptions("plan")[0].id).toBe("approve:manual");
  });

  test("keep planning is the only reject option", () => {
    const options = planOptions("manual");
    expect(options.filter((option) => option.kind === "reject_once").map((option) => option.id)).toEqual([KEEP_PLANNING]);
  });

  test("reads the picked mode from the answer and refuses anything else", () => {
    expect(approvedMode("approve:auto")).toBe("auto");
    expect(approvedMode("approve:manual")).toBe("manual");
    expect(approvedMode("approve:bypass")).toBeNull();
    expect(approvedMode("approve:plan")).toBeNull();
    expect(approvedMode("allow_once")).toBeNull();
    expect(approvedMode(KEEP_PLANNING)).toBeNull();
    expect(approvedMode("reject_once")).toBeNull();
  });
});
