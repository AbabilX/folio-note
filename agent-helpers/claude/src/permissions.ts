import type { CanUseTool, HookCallback, PermissionResult } from "@anthropic-ai/claude-agent-sdk";
import { state } from "./state";
import { cairnToolName, toolCard } from "./tools";
import type { PermissionOption } from "./types";
import { emit } from "./wire";

export const WRITES_OFF = 'Changing notes is turned off in Cairn. Turn on "Let the agent change my notes" to allow it.';
export const ASK_IN_CHAT = "Cairn cannot show question forms. Ask the user in plain text in your reply instead.";
const PROMPT_ALWAYS_CAIRN = new Set(["trash_node", "attach_file"]);

export function writeDenied(name: string): boolean {
  return !state.allowWrites && state.writeTools.has(name);
}

export function isAutoSafeCairnCall(name: string, input: unknown): boolean {
  if (!state.allowWrites || state.choices.mode !== "acceptEdits") return false;
  const tool = cairnToolName(name);
  if (!tool || PROMPT_ALWAYS_CAIRN.has(tool)) return false;
  if (tool !== "batch") return true;
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const calls = (input as { calls?: unknown }).calls;
  if (!Array.isArray(calls) || calls.length === 0) return false;
  return calls.every((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const inner = (entry as { tool?: unknown }).tool;
    return typeof inner === "string" && inner.length > 0 && inner !== "batch" && !PROMPT_ALWAYS_CAIRN.has(inner);
  });
}

function denyWrite(id: string, name: string, input: unknown): void {
  emit({ type: "permission_auto_denied", tool: toolCard(id, name, input, "declined"), reason: WRITES_OFF });
}

export const writeGuard: HookCallback = async (input, toolUseID) => {
  if (input.hook_event_name !== "PreToolUse" || !writeDenied(input.tool_name)) return {};
  denyWrite(toolUseID ?? input.tool_use_id, input.tool_name, input.tool_input);
  return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: WRITES_OFF } };
};

export function permissionOptions(canRemember: boolean): PermissionOption[] {
  const options: PermissionOption[] = [{ id: "allow_once", name: "Allow", kind: "allow_once" }];
  if (canRemember) options.push({ id: "allow_always", name: "Always allow", kind: "allow_always" });
  options.push({ id: "reject_once", name: "Deny", kind: "reject_once" });
  return options;
}

export function waitForAnswer(id: string, signal?: AbortSignal): Promise<string> {
  return new Promise((resolve) => {
    state.pending.set(id, resolve);
    signal?.addEventListener("abort", () => {
      state.pending.delete(id);
      resolve("reject_once");
    }, { once: true });
  });
}

export function decisionFor(optionId: string, input: Record<string, unknown>, suggestions: unknown[] | undefined): PermissionResult {
  if (optionId === "allow_once") return { behavior: "allow", updatedInput: input };
  if (optionId === "allow_always") return { behavior: "allow", updatedInput: input, updatedPermissions: (suggestions ?? []) as never };
  return { behavior: "deny", message: "The user declined this action." };
}

export const canUseTool: CanUseTool = async (name, input, options) => {
  const id = String((options as { toolUseID?: string }).toolUseID ?? `tool-${Date.now()}`);
  if (writeDenied(name)) {
    denyWrite(id, name, input);
    return { behavior: "deny", message: WRITES_OFF };
  }
  if (name === "AskUserQuestion") return { behavior: "deny", message: ASK_IN_CHAT };
  if (isAutoSafeCairnCall(name, input)) return { behavior: "allow", updatedInput: input };
  const tool = toolCard(id, name, input, "pending");
  if (options.decisionReason) tool.output = options.decisionReason;
  const choices = permissionOptions(Boolean(options.suggestions?.length));
  emit({ type: "permission_requested", request: { request_id: id, tool, options: choices } });
  const picked = await waitForAnswer(id, options.signal);
  return decisionFor(picked, input, options.suggestions);
};

export function answer(requestId: string, optionId: string): void {
  const resolve = state.pending.get(requestId);
  if (!resolve) return;
  state.pending.delete(requestId);
  resolve(optionId);
}

export function rejectAllPending(): void {
  for (const id of [...state.pending.keys()]) answer(id, "reject_once");
}
