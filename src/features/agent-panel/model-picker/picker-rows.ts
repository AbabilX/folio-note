import type { AgentStatus, SessionInfo } from "../model/agent-types";
import { currentName, firstOption } from "../model/options";
import { detectModelBrand, groupModelValues, type ModelBrand, type ModelVariantItem } from "./model-brand";
import { hasSideOptions } from "./side-rows";

export type PickerRow =
  | { kind: "header"; key: string; name: string }
  | { kind: "note"; key: string; text: string; working: boolean }
  | {
      kind: "value";
      key: string;
      optionId: string;
      valueId: string;
      name: string;
      variant: string;
      brand: ModelBrand;
      description?: string;
      selected: boolean;
      editable: boolean;
      variants: ModelVariantItem[];
    }
  | { kind: "agent"; key: string; agentId: string; name: string; note: string; brand: ModelBrand };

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

function startingNote(agent: AgentStatus): string {
  return `Starting ${agent.name}…`;
}

function currentNote(agent: AgentStatus, session: SessionInfo | null, exited: string | null | undefined): string | null {
  if (!agent.found) return "Not installed";
  if (!agent.ready) return agent.problem ?? "Needs setup";
  if (session?.agent === agent.id && session.needs_sign_in) return "Sign in required";
  if (exited) return "Stopped";
  if (!session || session.agent !== agent.id) return startingNote(agent);
  return null;
}

function modelRows(agent: AgentStatus, input: BuildInput, query: string): PickerRow[] {
  const note = currentNote(agent, input.session, input.exited);
  if (note) return query ? [] : [{ kind: "note", key: "status", text: note, working: note === startingNote(agent) }];
  const session = input.session!;
  const model = firstOption(session, "model");
  const effort = effortVariant(session);
  const canEdit = hasSideOptions(session);
  if (!model) {
    if (query && !matches(agent.name, query)) return [];
    return [
      {
        kind: "value",
        key: "only",
        optionId: "",
        valueId: "",
        name: agent.name,
        variant: effort,
        brand: detectModelBrand(agent.name, agent.id),
        selected: true,
        editable: canEdit,
        variants: [],
      },
    ];
  }
  const agentMatches = matches(agent.name, query);
  const groups = groupModelValues(model.values, model.current, agent.id);
  return groups
    .filter(
      (group) =>
        !query ||
        agentMatches ||
        matches(group.name, query) ||
        group.variants.some((item) => matches(item.fullName, query)),
    )
    .map((group): PickerRow => {
      const hasVariants = group.variants.length > 0;
      const variant = hasVariants ? group.activeVariant : group.selected ? effort : "";
      const editable = hasVariants || (group.selected && canEdit);
      return {
        kind: "value",
        key: group.key,
        optionId: model.id,
        valueId: group.activeValueId,
        name: group.name,
        variant,
        brand: group.brand,
        description: group.description,
        selected: group.selected,
        editable,
        variants: group.variants,
      };
    });
}

function otherAgentRow(agent: AgentStatus): PickerRow {
  const note = !agent.found ? "Not installed" : agent.ready ? "" : "Needs setup";
  return {
    kind: "agent",
    key: `agent-${agent.id}`,
    agentId: agent.id,
    name: agent.name,
    note,
    brand: detectModelBrand(agent.name, agent.id),
  };
}

export function buildRows(input: BuildInput): PickerRow[] {
  const query = input.query.trim().toLowerCase();
  const current = input.agents.find((agent) => agent.id === input.agentId);
  const others = input.agents.filter((agent) => agent.id !== input.agentId);

  const currentRows = current ? modelRows(current, input, query) : [];
  const otherRows = others
    .filter((agent) => !query || matches(agent.name, query))
    .map((agent) => otherAgentRow(agent));

  if (otherRows.length === 0) return currentRows;
  return [...currentRows, { kind: "header", key: "header-agents", name: "Agents" }, ...otherRows];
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
