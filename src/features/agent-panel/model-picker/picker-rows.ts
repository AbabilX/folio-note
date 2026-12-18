import type { AgentStatus, SessionInfo } from "../model/agent-types";
import { currentName, firstOption } from "../model/options";
import { hasSideOptions } from "./side-rows";

export type PickerRow =
  | { kind: "header"; key: string; name: string }
  | { kind: "note"; key: string; text: string }
  | { kind: "value"; key: string; optionId: string; valueId: string; name: string; variant: string; selected: boolean; editable: boolean }
  | { kind: "agent"; key: string; agentId: string; name: string; note: string };

interface BuildInput {
  agents: AgentStatus[];
  agentId: string;
  session: SessionInfo | null;
  query: string;
  exited?: string | null;
}

function matches(text: string, query: string): boolean {
  return text.toLowerCase().includes(query);
}

function effortVariant(session: SessionInfo): string {
  const effort = firstOption(session, "thought_level");
  return effort && effort.current !== "default" ? currentName(effort) : "";
}

function currentNote(agent: AgentStatus, session: SessionInfo | null, exited: string | null | undefined): string | null {
  if (!agent.found) return "Not installed";
  if (!agent.ready) return agent.problem ?? "Needs setup";
  if (session?.agent === agent.id && session.needs_sign_in) return "Sign in required";
  if (exited) return "Stopped";
  if (!session || session.agent !== agent.id) return `Starting ${agent.name}…`;
  return null;
}

function modelRows(agent: AgentStatus, input: BuildInput, query: string): PickerRow[] {
  const note = currentNote(agent, input.session, input.exited);
  if (note) return query ? [] : [{ kind: "note", key: "status", text: note }];
  const session = input.session!;
  const model = firstOption(session, "model");
  const variant = effortVariant(session);
  const canEdit = hasSideOptions(session);
  if (!model) {
    if (query && !matches(agent.name, query)) return [];
    return [{ kind: "value", key: "only", optionId: "", valueId: "", name: agent.name, variant, selected: true, editable: canEdit }];
  }
  const agentMatches = matches(agent.name, query);
  return model.values
    .filter((value) => agentMatches || matches(value.name, query))
    .map((value): PickerRow => {
      const selected = value.id === model.current;
      return { kind: "value", key: `model-${value.id}`, optionId: model.id, valueId: value.id, name: value.name, variant: selected ? variant : "", selected, editable: selected && canEdit };
    });
}

function otherAgentRow(agent: AgentStatus): PickerRow {
  const note = !agent.found ? "Not installed" : agent.ready ? "" : "Needs setup";
  return { kind: "agent", key: `agent-${agent.id}`, agentId: agent.id, name: `Use ${agent.name}`, note };
}

function agentRows(agent: AgentStatus, input: BuildInput, query: string): PickerRow[] {
  const header: PickerRow = { kind: "header", key: `header-${agent.id}`, name: agent.name };
  const rows = agent.id === input.agentId ? modelRows(agent, input, query) : [otherAgentRow(agent)];
  const shown = agent.id === input.agentId || !query || matches(agent.name, query) ? rows : [];
  return shown.length === 0 ? [] : [header, ...shown];
}

export function buildRows(input: BuildInput): PickerRow[] {
  const query = input.query.trim().toLowerCase();
  const current = input.agents.filter((agent) => agent.id === input.agentId);
  const others = input.agents.filter((agent) => agent.id !== input.agentId);
  return [...current, ...others].flatMap((agent) => agentRows(agent, input, query));
}

export function moveInList(count: number, from: number, delta: number): number {
  if (count === 0) return -1;
  return (from + delta + count) % count;
}

export function stepIndex(rows: { kind: string }[], from: number, delta: number, selectable = ["value", "agent"]): number {
  const indexes = rows.flatMap((row, index) => (selectable.includes(row.kind) ? [index] : []));
  if (indexes.length === 0) return -1;
  const position = indexes.indexOf(from);
  if (position === -1) return delta > 0 ? indexes[0] : indexes[indexes.length - 1];
  return indexes[moveInList(indexes.length, position, delta)];
}
