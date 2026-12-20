import type { AccessMode, PermissionOption } from "./types";

export const KEEP_PLANNING = "keep_planning";
export const KEEP_PLANNING_REASON = "The user wants to keep planning. Stay in plan mode, change nothing, and refine the plan with them.";

const APPROVE = "approve:";
const AFTER_PLAN: AccessMode[] = ["manual", "accept_edits", "auto"];
const NAMES: Record<AccessMode, string> = { auto: "Auto", manual: "Manual", accept_edits: "Accept edits", plan: "Plan", bypass: "Bypass permissions" };

export function planOptions(before: AccessMode): PermissionOption[] {
  const first = AFTER_PLAN.includes(before) ? before : "manual";
  const order = [first, ...AFTER_PLAN.filter((mode) => mode !== first)];
  const approvals = order.map((mode): PermissionOption => ({ id: APPROVE + mode, name: `Approve · ${NAMES[mode]}`, kind: "allow_once" }));
  return [...approvals, { id: KEEP_PLANNING, name: "Keep planning", kind: "reject_once" }];
}

export function approvedMode(optionId: string): AccessMode | null {
  if (!optionId.startsWith(APPROVE)) return null;
  const mode = optionId.slice(APPROVE.length) as AccessMode;
  return AFTER_PLAN.includes(mode) ? mode : null;
}
