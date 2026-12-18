import type { SessionInfo, Usage } from "./agent-types";
import { currentName, firstOption } from "./options";

export interface AccessChipModel {
  label: string;
  canWrite: boolean;
  modeName: string;
}

function shortMode(id: string, name: string): string {
  if (id === "plan" || name.toLowerCase().includes("plan")) return "Plan";
  if (id === "acceptEdits" || name.toLowerCase().includes("accept")) return "Auto";
  if (id === "default" || name.toLowerCase().includes("ask")) return "Ask";
  return name.split(" ")[0] || name;
}

export function accessChipModel(session: SessionInfo | null, allowWrites: boolean): AccessChipModel {
  const mode = firstOption(session, "mode");
  const modeName = currentName(mode);
  if (!allowWrites) return { label: "Read only", canWrite: false, modeName };
  if (!mode || !modeName) return { label: "Read & Write", canWrite: true, modeName: "" };
  const short = shortMode(mode.current, modeName);
  if (short === "Plan") return { label: "Plan", canWrite: true, modeName };
  return { label: `Edit · ${short}`, canWrite: true, modeName };
}

export function contextPercent(usage: Usage | undefined): number | null {
  if (!usage || typeof usage.context_used !== "number" || typeof usage.context_size !== "number" || usage.context_size <= 0) {
    return null;
  }
  return Math.min(100, Math.max(0, Math.round((usage.context_used / usage.context_size) * 100)));
}
