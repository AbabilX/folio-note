import { describe, expect, test } from "bun:test";
import type { PermissionRequest } from "./agent-types";
import { parsePlanApproval, planResult } from "./plan-approval";

const request: PermissionRequest = {
  request_id: "p",
  tool: { id: "t", title: "ExitPlanMode", kind: "other", status: "pending", input: { plan: "1. Add a line" } },
  options: [
    { id: "approve:accept_edits", name: "Approve · Accept edits", kind: "allow_once" },
    { id: "approve:manual", name: "Approve · Manual", kind: "allow_once" },
    { id: "keep_planning", name: "Keep planning", kind: "reject_once" },
  ],
};

describe("plan approval", () => {
  test("reads the plan, the modes to pick from (first is the default) and keep planning", () => {
    expect(parsePlanApproval(request)).toEqual({
      plan: "1. Add a line",
      modes: [
        { id: "approve:accept_edits", name: "Accept edits" },
        { id: "approve:manual", name: "Manual" },
      ],
      keepId: "keep_planning",
    });
  });

  test("ordinary permission requests are not plan approvals", () => {
    const plain = { ...request, options: [{ id: "allow_once", name: "Allow", kind: "allow_once" as const }] };
    expect(parsePlanApproval(plain)).toBeNull();
  });

  test("says what the user decided", () => {
    const approval = parsePlanApproval(request)!;
    expect(planResult(approval, "approve:manual")).toBe("Approved · switched to Manual");
    expect(planResult(approval, "keep_planning")).toBe("Kept planning");
    expect(planResult(approval, "withdrawn")).toBe("No longer needed");
    expect(planResult(approval, "")).toBe("");
  });
});
