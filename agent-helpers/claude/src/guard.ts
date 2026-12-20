import { decideTool, type ToolDecision } from "./access";
import { folioToolName, kindOf } from "./tools";
import type { AccessMode } from "./types";

export type HookVerdict = ToolDecision | "defer";

const ALWAYS_ASK = ["ExitPlanMode", "AskUserQuestion"];
const CHANGING_KINDS = ["edit", "delete", "move", "execute", "fetch"];

function changesSomething(name: string): boolean {
  return Boolean(folioToolName(name)) || CHANGING_KINDS.includes(kindOf(name));
}

export function hookVerdict(mode: AccessMode, name: string, input: unknown, alwaysAllowed: Set<string>): HookVerdict {
  if (ALWAYS_ASK.includes(name)) return "ask";
  const decision = decideTool(mode, name, input);
  if (decision !== "ask") return decision;
  if (alwaysAllowed.has(name)) return "allow";
  return changesSomething(name) ? "ask" : "defer";
}
