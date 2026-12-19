import type { CanUseTool, HookCallback, PermissionResult } from "@anthropic-ai/claude-agent-sdk";
import { decideTool } from "./access";
import { reportSession } from "./mode";
import { isQuestionInput, parseQuestionAnswers, questionOptions } from "./question";
import { state } from "./state";
import { toolCard } from "./tools";
import type { PermissionOption } from "./types";
import { emit } from "./wire";

export const ASK_IN_CHAT = "Folio Note cannot show question forms. Ask the user in plain text in your reply instead.";

function reportDenied(id: string, name: string, input: unknown, reason: string): void {
  emit({ type: "permission_auto_denied", tool: toolCard(id, name, input, "declined"), reason });
}

export const writeGuard: HookCallback = async (input, toolUseID) => {
  if (input.hook_event_name !== "PreToolUse") return {};
  const decision = decideTool(state.accessMode, input.tool_name, input.tool_input);
  if (decision === "ask") return {};
  if (decision === "allow") return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "allow" } };
  reportDenied(toolUseID ?? input.tool_use_id, input.tool_name, input.tool_input, decision.deny);
  return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: decision.deny } };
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

function leavePlanMode(): void {
  state.accessMode = "manual";
  void state.query?.setPermissionMode("default").catch(() => undefined);
  reportSession();
}

async function handleQuestion(id: string, input: Record<string, unknown>, signal?: AbortSignal): Promise<PermissionResult> {
  if (!isQuestionInput(input)) return { behavior: "deny", message: ASK_IN_CHAT };
  const tool = toolCard(id, "AskUserQuestion", input, "pending");
  emit({ type: "permission_requested", request: { request_id: id, tool, options: questionOptions() } });
  const picked = await waitForAnswer(id, signal);
  if (picked === "reject_once") return { behavior: "deny", message: "The user skipped this question." };
  const answers = parseQuestionAnswers(picked);
  if (!answers) return { behavior: "deny", message: "The user did not provide an answer." };
  return { behavior: "allow", updatedInput: { ...input, answers } };
}

export const canUseTool: CanUseTool = async (name, input, options) => {
  const id = String((options as { toolUseID?: string }).toolUseID ?? `tool-${Date.now()}`);
  if (name === "AskUserQuestion") return handleQuestion(id, input, options.signal);
  const decision = decideTool(state.accessMode, name, input);
  if (decision === "allow") return { behavior: "allow", updatedInput: input };
  if (decision !== "ask") {
    reportDenied(id, name, input, decision.deny);
    return { behavior: "deny", message: decision.deny };
  }
  const tool = toolCard(id, name, input, "pending");
  if (options.decisionReason) tool.output = options.decisionReason;
  emit({ type: "permission_requested", request: { request_id: id, tool, options: permissionOptions(Boolean(options.suggestions?.length)) } });
  const picked = await waitForAnswer(id, options.signal);
  const result = decisionFor(picked, input, options.suggestions);
  if (name === "ExitPlanMode" && result.behavior === "allow") leavePlanMode();
  return result;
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
