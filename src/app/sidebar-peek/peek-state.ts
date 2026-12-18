export type PeekPhase = "hidden" | "arming" | "peeking" | "leaving";
export type PeekEvent = "enter-edge" | "leave-edge" | "enter-sidebar" | "leave-sidebar" | "timer" | "escape" | "pin";

export interface PeekStep {
  phase: PeekPhase;
  waitMs?: number;
}

export const ARM_MS = 120;
export const LEAVE_MS = 300;

export function nextPeek(phase: PeekPhase, event: PeekEvent): PeekStep {
  if (event === "escape" || event === "pin") return { phase: "hidden" };
  if (phase === "hidden") return event === "enter-edge" ? { phase: "arming", waitMs: ARM_MS } : { phase };
  if (phase === "arming") {
    if (event === "timer" || event === "enter-sidebar") return { phase: "peeking" };
    if (event === "leave-edge") return { phase: "hidden" };
    return { phase };
  }
  if (phase === "peeking") return event === "leave-sidebar" ? { phase: "leaving", waitMs: LEAVE_MS } : { phase };
  if (event === "timer") return { phase: "hidden" };
  if (event === "enter-sidebar" || event === "enter-edge") return { phase: "peeking" };
  return { phase };
}

export function isShown(phase: PeekPhase) {
  return phase === "peeking" || phase === "leaving";
}
