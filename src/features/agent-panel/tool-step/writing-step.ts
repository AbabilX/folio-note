import type { ToolCard } from "../model/agent-types";
import { stepKind, type StepKind } from "../model/step-info";

const WRITE_KINDS: StepKind[] = ["create", "edit", "move", "rename", "trash"];

export function isWritingToPage(tool: ToolCard): boolean {
  return tool.status === "running" && tool.folio_tool !== undefined && WRITE_KINDS.includes(stepKind(tool));
}
