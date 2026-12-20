import { accessModeOf, sdkModeOf } from "./access";
import { sessionInfo } from "./options";
import { state } from "./state";
import type { AccessMode, SessionInfo } from "./types";
import { emit } from "./wire";

export function sessionNow(): SessionInfo {
  return sessionInfo(state.models, state.choices, state.sessionId, state.commands, state.accessMode, [...state.alwaysAllowed]);
}

export function reportSession(): void {
  emit({ type: "session_updated", session: sessionNow() });
}

export function enterMode(mode: AccessMode): void {
  if (mode === "plan" && state.accessMode !== "plan") state.modeBeforePlan = state.accessMode;
  state.accessMode = mode;
}

export async function applyAccessMode(mode: AccessMode): Promise<void> {
  const before = state.accessMode;
  enterMode(mode);
  try {
    const answer = await state.query?.setPermissionMode(sdkModeOf(mode));
    const taken = mode === "auto" ? "auto" : accessModeOf(answer?.mode);
    state.accessMode = taken ?? mode;
  } catch (error) {
    state.accessMode = before;
    emit({ type: "notice", text: `Claude Code refused that mode: ${String((error as Error)?.message ?? error)}` });
  }
  reportSession();
}

export function resetAllowed(): void {
  state.alwaysAllowed.clear();
  reportSession();
}
