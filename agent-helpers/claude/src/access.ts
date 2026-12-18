import type { PermissionMode } from "@anthropic-ai/claude-agent-sdk";
import { cairnToolName, kindOf } from "./tools";
import type { AccessMode } from "./types";

export const PLAN_REASON = "Plan mode is on in Folio Note, so nothing can be changed. Present your plan; the user switches the mode when they want you to edit.";
export const AUTO_BLOCKED_REASON =
  "Auto mode in Folio Note blocks commands, web access and file changes outside the notes. The user can switch to Manual to be asked instead.";

export type ToolDecision = "allow" | "ask" | { deny: string };

const SDK_MODES: Record<AccessMode, PermissionMode> = {
  auto: "auto",
  manual: "default",
  accept_edits: "acceptEdits",
  plan: "plan",
  bypass: "bypassPermissions",
};
const CAIRN_READS = ["list_spaces", "list_tree", "list_trash", "search", "grep", "read_page", "read_file", "page_outline"];
const ASK_ALWAYS_CAIRN = ["attach_file"];

export function sdkModeOf(mode: AccessMode): PermissionMode {
  return SDK_MODES[mode];
}

export function accessModeOf(mode: PermissionMode | undefined): AccessMode | undefined {
  const found = Object.entries(SDK_MODES).find(([, sdkMode]) => sdkMode === mode);
  return found?.[0] as AccessMode | undefined;
}

function isSafeNoteWrite(tool: string, input: unknown): boolean {
  if (ASK_ALWAYS_CAIRN.includes(tool)) return false;
  if (tool !== "batch") return true;
  const calls = (input as { calls?: unknown } | null)?.calls;
  if (!Array.isArray(calls) || calls.length === 0) return false;
  return calls.every((entry) => {
    const inner = (entry as { tool?: unknown } | null)?.tool;
    return typeof inner === "string" && inner.length > 0 && inner !== "batch" && !ASK_ALWAYS_CAIRN.includes(inner);
  });
}

function decideNoteWrite(mode: AccessMode, tool: string, input: unknown): ToolDecision {
  if (mode === "plan") return { deny: PLAN_REASON };
  if (mode === "manual") return "ask";
  return isSafeNoteWrite(tool, input) ? "allow" : "ask";
}

function decideOtherTool(mode: AccessMode, kind: string): ToolDecision {
  const looksOnly = ["read", "search", "think"].includes(kind);
  const changesFiles = ["edit", "delete", "move"].includes(kind);
  if (mode === "manual") return "ask";
  if (looksOnly) return "allow";
  if (mode === "accept_edits") return changesFiles ? "allow" : "ask";
  if (mode === "plan") return changesFiles || kind === "execute" ? { deny: PLAN_REASON } : "ask";
  return changesFiles || kind === "execute" || kind === "fetch" ? { deny: AUTO_BLOCKED_REASON } : "ask";
}

export function decideTool(mode: AccessMode, name: string, input: unknown): ToolDecision {
  if (mode === "bypass") return "allow";
  const cairn = cairnToolName(name);
  if (cairn && CAIRN_READS.includes(cairn)) return "allow";
  if (cairn) return decideNoteWrite(mode, cairn, input);
  return decideOtherTool(mode, kindOf(name));
}
