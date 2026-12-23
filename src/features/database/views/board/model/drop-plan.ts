import type { DatabaseRow } from "../../../../../lib/types";
import type { Column } from "../../../model/field-ref";
import { groupDropValue, type RowGroup } from "../../../model/group-rows";

export interface DropInput {
  column: Column;
  groups: RowGroup[];
  allRows: DatabaseRow[];
  rowId: number;
  fromKey: string;
  toKey: string;
  slot: number;
  sorted: boolean;
  canReorder: boolean;
}

export interface DropPlan {
  value?: string | null;
  moveTo?: number;
}

export function slotWithout(slot: number, cardIds: number[], rowId: number): number {
  const own = cardIds.indexOf(rowId);
  return own >= 0 && slot > own ? slot - 1 : slot;
}

function placeFor({ groups, allRows, rowId, fromKey, toKey, slot }: DropInput): number | undefined {
  const others = allRows.map((row) => row.node.id).filter((id) => id !== rowId);
  const column = groups.find((group) => group.key === toKey)?.rows.map((row) => row.node.id) ?? [];
  if (fromKey === toKey && slot === column.indexOf(rowId)) return undefined;
  const cards = column.filter((id) => id !== rowId);
  if (cards.length === 0) return undefined;
  const index = slot < cards.length ? others.indexOf(cards[slot]) : others.indexOf(cards[cards.length - 1]) + 1;
  return index === allRows.findIndex((row) => row.node.id === rowId) ? undefined : index;
}

export function planDrop(input: DropInput): DropPlan | null {
  const { column, allRows, rowId, fromKey, toKey, sorted, canReorder } = input;
  const row = allRows.find(({ node }) => node.id === rowId);
  if (!row) return null;
  const plan: DropPlan = {};
  if (fromKey !== toKey) plan.value = groupDropValue(row, column, fromKey, toKey);
  const moveTo = sorted || !canReorder ? undefined : placeFor(input);
  if (moveTo !== undefined) plan.moveTo = moveTo;
  return Object.keys(plan).length ? plan : null;
}
