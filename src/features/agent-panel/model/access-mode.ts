import type { AccessMode, SessionInfo, Usage } from "./agent-types";

export interface AccessModeChoice {
  id: AccessMode;
  name: string;
  description: string;
}

export interface AccessRow extends AccessModeChoice {
  checked: boolean;
  disabled: boolean;
  note: string;
}

export const ACCESS_MODE_CHOICES: AccessModeChoice[] = [
  { id: "auto", name: "Auto", description: "Runs what it judges lower-risk, blocks the rest, rarely asks" },
  { id: "manual", name: "Manual", description: "Asks before edits and most commands" },
  { id: "accept_edits", name: "Accept edits", description: "Edits and deletes notes without asking" },
  { id: "plan", name: "Plan", description: "Explores and presents a plan before editing" },
  { id: "bypass", name: "Bypass permissions", description: "Runs even dangerous commands without asking" },
];

export function isAccessMode(value: unknown): value is AccessMode {
  return ACCESS_MODE_CHOICES.some((choice) => choice.id === value);
}

export function accessRows(session: SessionInfo | null, current: AccessMode, agentName: string): AccessRow[] {
  return ACCESS_MODE_CHOICES.map((choice) => {
    const supported = !session || session.access_modes.includes(choice.id);
    return { ...choice, checked: choice.id === current, disabled: !supported, note: supported ? "" : `Not supported by ${agentName}` };
  });
}

export function accessChip(mode: AccessMode): { label: string; warning: boolean } {
  const choice = ACCESS_MODE_CHOICES.find((entry) => entry.id === mode) ?? ACCESS_MODE_CHOICES[1];
  return { label: choice.name, warning: choice.id === "bypass" };
}

export function shownAccessMode(session: SessionInfo | null, threadMode: AccessMode | undefined, defaultMode: AccessMode): AccessMode {
  return session?.access_mode ?? threadMode ?? defaultMode;
}

export function savedAccessMode(stored: Record<string, unknown>): AccessMode {
  if (isAccessMode(stored.accessMode)) return stored.accessMode;
  return stored.allowWrites === true ? "accept_edits" : "manual";
}

export function defaultAfterPick(picked: AccessMode, previousDefault: AccessMode): AccessMode {
  return picked === "bypass" ? previousDefault : picked;
}

export function contextPercent(usage: Usage | undefined): number | null {
  if (!usage || typeof usage.context_used !== "number" || typeof usage.context_size !== "number" || usage.context_size <= 0) {
    return null;
  }
  return Math.min(100, Math.max(0, Math.round((usage.context_used / usage.context_size) * 100)));
}
