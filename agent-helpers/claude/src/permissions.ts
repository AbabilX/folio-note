import type { CanUseTool, HookCallback, PermissionResult } from "@anthropic-ai/claude-agent-sdk";
import { decideTool, sdkModeOf } from "./access";
import { hookVerdict } from "./guard";
import { reportSession } from "./mode";
import { KEEP_PLANNING_REASON, approvedMode, planOptions } from "./plan";
import { BAD_QUESTION, parseQuestionAnswers, questionOptions, readQuestionInput } from "./question";
import { state } from "./state";
import { folioToolName, toolCard } from "./tools";
import type { PermissionOption } from "./types";
import { emit } from "./wire";

const NEVER_REMEMBER = ["attach_file", "delete_database_field", "batch"];

function reportDenied(id: string, name: string, input: unknown, reason: string): void {
  emit({ type: "permission_auto_denied", tool: toolCard(id, name, input, "declined"), reason });
}

function hookAnswer(decision: "allow" | "ask" | "deny", reason?: string) {
  const output = { hookEventName: "PreToolUse" as const, permissionDecision: decision };
  return { hookSpecificOutput: reason ? { ...output, permissionDecisionReason: reason } : output };
}

export const writeGuard: HookCallback = async (input, toolUseID) => {
  if (input.hook_event_name !== "PreToolUse") return {};
  const verdict = hookVerdict(state.accessMode, input.tool_name, input.tool_input, state.alwaysAllowed);
  if (verdict === "defer") return {};
  if (verdict === "allow" || verdict === "ask") return hookAnswer(verdict);
  reportDenied(toolUseID ?? input.tool_use_id, input.tool_name, input.tool_input, verdict.deny);
  return hookAnswer("deny", verdict.deny);
};

export function canRemember(name: string): boolean {
  const folio = folioToolName(name);
  return Boolean(folio) && !NEVER_REMEMBER.includes(folio!);
}

export function permissionOptions(remember: boolean): PermissionOption[] {
  const options: PermissionOption[] = [{ id: "allow_once", name: "Allow", kind: "allow_once" }];
  if (remember) options.push({ id: "allow_always", name: "Always allow", kind: "allow_always" });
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

export function decisionFor(optionId: string, input: Record<string, unknown>): PermissionResult {
  if (optionId === "allow_once" || optionId === "allow_always") return { behavior: "allow", updatedInput: input };
  return { behavior: "deny", message: "The user declined this action." };
}

async function handlePlanExit(id: string, input: Record<string, unknown>, signal?: AbortSignal): Promise<PermissionResult> {
  if (state.accessMode !== "plan") return { behavior: "allow", updatedInput: input };
  const tool = toolCard(id, "ExitPlanMode", input, "pending");
  emit({ type: "permission_requested", request: { request_id: id, tool, options: planOptions(state.modeBeforePlan) } });
  const mode = approvedMode(await waitForAnswer(id, signal));
  if (!mode) return { behavior: "deny", message: KEEP_PLANNING_REASON };
  state.accessMode = mode;
  reportSession();
  return { behavior: "allow", updatedInput: input, updatedPermissions: [{ type: "setMode", mode: sdkModeOf(mode), destination: "session" }] };
}

async function handleQuestion(id: string, raw: Record<string, unknown>, signal?: AbortSignal): Promise<PermissionResult> {
  const input = readQuestionInput(raw);
  if (!input) return { behavior: "deny", message: BAD_QUESTION };
  const tool = toolCard(id, "AskUserQuestion", input, "pending");
  emit({ type: "permission_requested", request: { request_id: id, tool, options: questionOptions() } });
  const picked = await waitForAnswer(id, signal);
  if (picked === "reject_once") return { behavior: "deny", message: "The user skipped this question." };
  const answers = parseQuestionAnswers(picked);
  if (!answers) return { behavior: "deny", message: "The user did not provide an answer." };
  return { behavior: "allow", updatedInput: { ...input, answers } };
}

async function askUser(id: string, name: string, input: Record<string, unknown>, reason: string | undefined, signal?: AbortSignal): Promise<PermissionResult> {
  const tool = toolCard(id, name, input, "pending");
  if (reason) tool.output = reason;
  const remember = canRemember(name);
  emit({ type: "permission_requested", request: { request_id: id, tool, options: permissionOptions(remember) } });
  const picked = await waitForAnswer(id, signal);
  if (picked === "allow_always" && remember) {
    state.alwaysAllowed.add(name);
    reportSession();
  }
  return decisionFor(picked, input);
}

export const canUseTool: CanUseTool = async (name, input, options) => {
  const id = String((options as { toolUseID?: string }).toolUseID ?? `tool-${Date.now()}`);
  if (name === "AskUserQuestion") return handleQuestion(id, input, options.signal);
  if (name === "ExitPlanMode") return handlePlanExit(id, input, options.signal);
  const decision = decideTool(state.accessMode, name, input);
  if (decision === "allow") return { behavior: "allow", updatedInput: input };
  if (decision !== "ask") {
    reportDenied(id, name, input, decision.deny);
    return { behavior: "deny", message: decision.deny };
  }
  if (state.alwaysAllowed.has(name)) return { behavior: "allow", updatedInput: input };
  return askUser(id, name, input, options.decisionReason, options.signal);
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
