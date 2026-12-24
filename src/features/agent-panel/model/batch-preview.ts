import { askingVerb } from "./asking-verb";
import type { ToolCard } from "./agent-types";
import { readableInput } from "./readable-input";
import { stepKind, type StepKind } from "./step-info";
import { fieldsOf, toolLabel } from "./steps";

const MOST_CHANGES = 8;

type TitleOf = (id: number) => string | undefined;

export interface AskedChange {
  kind: StepKind;
  label: string;
  detail: string;
}

function changeFrom(call: unknown, titleOf: TitleOf): AskedChange {
  const { tool: name, arguments: input } = fieldsOf(call);
  if (typeof name !== "string") return { kind: "other", label: "Unknown change", detail: "" };
  const tool: ToolCard = { id: "", title: name, kind: "edit", status: "pending", input, folio_tool: name };
  return { kind: stepKind(tool), label: askingVerb(toolLabel(tool, titleOf)), detail: name === "move_node" ? "" : readableInput(input, titleOf) };
}

export function batchChanges(input: unknown, titleOf: TitleOf): { changes: AskedChange[]; more: number } {
  const { calls } = fieldsOf(input);
  if (!Array.isArray(calls)) return { changes: [], more: 0 };
  const shown = calls.slice(0, MOST_CHANGES);
  return { changes: shown.map((call) => changeFrom(call, titleOf)), more: calls.length - shown.length };
}
