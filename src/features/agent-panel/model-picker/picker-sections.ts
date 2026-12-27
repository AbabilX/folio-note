import type { PickerRow } from "./picker-rows";

export type ModelRow = Exclude<PickerRow, { kind: "agent" | "header" }>;
export type AgentRow = Extract<PickerRow, { kind: "agent" }>;

/** A row with its place in the whole picker, which the arrow keys count by. */
export interface Placed<Row> {
  row: Row;
  index: number;
}

/** The models scroll. The agents stay in sight below them. */
export function pickerSections(rows: PickerRow[]): { models: Placed<ModelRow>[]; agents: Placed<AgentRow>[] } {
  const models: Placed<ModelRow>[] = [];
  const agents: Placed<AgentRow>[] = [];
  rows.forEach((row, index) => {
    if (row.kind === "agent") agents.push({ row, index });
    else if (row.kind !== "header") models.push({ row, index });
  });
  return { models, agents };
}
