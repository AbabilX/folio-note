import { AGENT_OPTIONS, EFFORTS, agentOption, modelFor } from "../model/agents";
import { effortFor, type EffortPrefs } from "../model/effort";
import { isInstalled } from "../model/pick-agent";
import type { FoundAgent } from "../model/types";

export interface PickerPrefs extends EffortPrefs {
  allowWrites: boolean;
}

export type PickerRow =
  | { kind: "header"; key: string; name: string }
  | { kind: "note"; key: string; text: string }
  | { kind: "model"; key: string; agentId: string; modelId: string; name: string; variant: string; selected: boolean; editable: boolean }
  | { kind: "keys"; key: string; text: string };

interface BuildInput {
  found: FoundAgent[];
  query: string;
  prefs: PickerPrefs;
}

function effortName(effortId: string): string {
  return EFFORTS.find((effort) => effort.id === effortId)?.name ?? "";
}

function agentRows(agentId: string, input: BuildInput, searching: boolean): PickerRow[] {
  const agent = agentOption(agentId);
  const query = input.query.trim().toLowerCase();
  const header: PickerRow = { kind: "header", key: `header-${agent.id}`, name: agent.name };

  if (!isInstalled(agent.id, input.found)) {
    if (searching) return [];
    return [header, { kind: "note", key: `note-${agent.id}`, text: `Not installed — ${agent.install}` }];
  }
  if (!agent.supported) {
    return searching ? [] : [header, { kind: "note", key: `note-${agent.id}`, text: agent.note }];
  }

  const agentMatches = agent.name.toLowerCase().includes(query);
  const selectedModel = modelFor(agent.id, input.prefs.models);
  const models = agent.models
    .filter((model) => agentMatches || model.name.toLowerCase().includes(query))
    .map((model): PickerRow => ({
      kind: "model",
      key: `${agent.id}-${model.id}`,
      agentId: agent.id,
      modelId: model.id,
      name: model.name,
      variant: agent.effort ? effortName(effortFor(input.prefs, agent.id, model.id)) : "",
      selected: input.prefs.agent === agent.id && selectedModel === model.id,
      editable: agent.effort,
    }));
  return models.length === 0 ? [] : [header, ...models];
}

export function buildRows(input: BuildInput): PickerRow[] {
  const searching = input.query.trim() !== "";
  const rows = AGENT_OPTIONS.flatMap((agent) => agentRows(agent.id, input, searching));
  if (searching) return rows;
  return [...rows, { kind: "keys", key: "keys", text: "Your API keys — coming soon" }];
}

export function chipParts(prefs: PickerPrefs): { name: string; variant: string } {
  const agent = agentOption(prefs.agent);
  const modelId = modelFor(agent.id, prefs.models);
  const model = agent.models.find((item) => item.id === modelId);
  const name = !model || model.id === "default" ? agent.name : model.name;
  const effort = agent.effort ? effortName(prefs.effort) : "";
  return { name, variant: prefs.allowWrites ? effort : "Read only" };
}

export function moveInList(count: number, from: number, delta: number): number {
  if (count === 0) return -1;
  return (from + delta + count) % count;
}

export function stepIndex(rows: PickerRow[], from: number, delta: number): number {
  const selectable = rows.flatMap((row, index) => (row.kind === "model" ? [index] : []));
  if (selectable.length === 0) return -1;
  const position = selectable.indexOf(from);
  if (position === -1) return delta > 0 ? selectable[0] : selectable[selectable.length - 1];
  return selectable[moveInList(selectable.length, position, delta)];
}
