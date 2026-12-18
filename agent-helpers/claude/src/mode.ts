import { accessModeOf, sdkModeOf } from "./access";
import { sessionInfo } from "./options";
import { state } from "./state";
import type { AccessMode } from "./types";
import { emit } from "./wire";

export function reportSession(): void {
  emit({ type: "session_updated", session: sessionInfo(state.models, state.choices, state.sessionId, state.commands, state.accessMode) });
}

export async function applyAccessMode(mode: AccessMode): Promise<void> {
  try {
    const answer = await state.query?.setPermissionMode(sdkModeOf(mode));
    const taken = mode === "auto" ? "auto" : accessModeOf(answer?.mode);
    state.accessMode = taken ?? mode;
  } catch (error) {
    emit({ type: "notice", text: `Claude Code refused that mode: ${String((error as Error)?.message ?? error)}` });
  }
  reportSession();
}
