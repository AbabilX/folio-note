import { useAgentPrefsStore } from "../../../../stores/agent-prefs-store";
import { agentApi } from "../../../agent-panel/model/agent-api";
import type { AccessMode, AgentEvent, PermissionRequest, SessionInfo } from "../../../agent-panel/model/agent-types";
import { nextChoice } from "../../../agent-panel/model/options";

export const INLINE_EDIT_THREAD = "folio-inline-edit";

let runCounter = 0;
let supersede: (() => void) | null = null;

function readOnlyMode(session: SessionInfo): AccessMode {
  return session.access_modes.includes("plan") ? "plan" : "manual";
}

async function applySavedModel(agentId: string, session: SessionInfo): Promise<void> {
  const saved = useAgentPrefsStore.getState().options[agentId] ?? {};
  const tried = new Set<string>();
  let current = session;
  for (let choice = nextChoice(current, saved, tried); choice; choice = nextChoice(current, saved, tried)) {
    tried.add(choice.optionId);
    current = await agentApi.setOption(INLINE_EDIT_THREAD, choice.optionId, choice.value).catch(() => current);
  }
}

function rejectPermission(request: PermissionRequest): void {
  const option = request.options.find((item) => item.kind === "reject_once") ?? request.options.find((item) => item.kind.startsWith("reject"));
  if (option) agentApi.respondPermission(INLINE_EDIT_THREAD, request.request_id, option.id).catch(() => undefined);
}

const CANCELLED: AgentEvent = { type: "turn_ended", end: { status: "cancelled", seconds: 0, steps: 0 } };

function failure(message: string): AgentEvent {
  return { type: "turn_ended", end: { status: "failed", message, seconds: 0, steps: 0 } };
}

export async function runInlineEdit(prompt: string, onEvent: (event: AgentEvent) => void): Promise<void> {
  supersede?.();
  const run = ++runCounter;
  supersede = () => onEvent(CANCELLED);
  const agentId = useAgentPrefsStore.getState().agent;
  const forward = (event: AgentEvent) => {
    if (run !== runCounter) return;
    if (event.type === "permission_requested") return rejectPermission(event.request);
    onEvent(event);
    if (event.type === "turn_ended" || event.type === "exited") void stopInlineEdit(run);
  };
  try {
    const session = await agentApi.startSession(agentId, INLINE_EDIT_THREAD, "plan", forward);
    if (run !== runCounter) return;
    if (session.needs_sign_in) {
      forward({ type: "setup_needed", issue: { kind: "sign_in", message: "Sign in to your agent first." } });
      return stopInlineEdit(run);
    }
    if (session.access_mode !== "plan") await agentApi.setAccessMode(INLINE_EDIT_THREAD, readOnlyMode(session)).catch(() => undefined);
    await applySavedModel(agentId, session);
    if (run !== runCounter) return;
    await agentApi.sendPrompt(INLINE_EDIT_THREAD, prompt, [], forward);
  } catch (error) {
    forward(failure(String(error)));
  }
}

async function stopInlineEdit(run: number): Promise<void> {
  if (run !== runCounter) return;
  supersede = null;
  await agentApi.closeSession(INLINE_EDIT_THREAD).catch(() => undefined);
}

export function cancelInlineEdit(): void {
  supersede = null;
  runCounter += 1;
  agentApi.cancel(INLINE_EDIT_THREAD).catch(() => undefined);
  agentApi.closeSession(INLINE_EDIT_THREAD).catch(() => undefined);
}
