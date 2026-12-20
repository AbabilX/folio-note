import type { PermissionRequest } from "./agent-types";

const APPROVE = "approve:";
const KEEP = "keep_planning";

export interface PlanApproval {
  plan: string;
  modes: { id: string; name: string }[];
  keepId: string;
}

function planText(input: unknown): string {
  const plan = (input as { plan?: unknown } | null)?.plan;
  return typeof plan === "string" ? plan : "";
}

export function parsePlanApproval(request: PermissionRequest): PlanApproval | null {
  const approvals = request.options.filter((option) => option.id.startsWith(APPROVE));
  const keep = request.options.find((option) => option.id === KEEP);
  if (approvals.length === 0 || !keep) return null;
  const modes = approvals.map((option) => ({ id: option.id, name: option.name.replace(/^Approve · /, "") }));
  return { plan: planText(request.tool.input), modes, keepId: keep.id };
}

export function planResult(approval: PlanApproval, answer: string): string {
  if (answer === "") return "";
  if (answer === approval.keepId) return "Kept planning";
  const mode = approval.modes.find((entry) => entry.id === answer);
  return mode ? `Approved · switched to ${mode.name}` : "No longer needed";
}
