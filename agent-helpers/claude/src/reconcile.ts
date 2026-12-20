import type { AccessMode } from "./types";

export type ModeFix = { adopt: AccessMode } | { reassert: AccessMode } | null;

export function reconcileMode(ours: AccessMode, reported: AccessMode | undefined): ModeFix {
  if (!reported || reported === ours) return null;
  if (ours === "auto" && reported === "manual") return null;
  if (reported === "plan") return { adopt: "plan" };
  return { reassert: ours };
}
