import type { AccessMode } from "./agent-types";

let confirmedThisRun = false;

export function needsBypassConfirm(mode: AccessMode): boolean {
  return mode === "bypass" && !confirmedThisRun;
}

export function rememberBypassConfirmed(): void {
  confirmedThisRun = true;
}

export function startingAccessMode(threadMode: AccessMode | undefined, defaultMode: AccessMode): AccessMode {
  const wanted = threadMode ?? defaultMode;
  return needsBypassConfirm(wanted) ? "manual" : wanted;
}
