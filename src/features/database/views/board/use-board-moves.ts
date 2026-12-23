import type { Column } from "../../model/field-ref";
import type { RowGroup } from "../../model/group-rows";
import { useDatabaseStore } from "../../store";
import { planDrop } from "./model/drop-plan";

interface BoardMovesInput {
  databaseId: number;
  column: Column;
  groups: RowGroup[];
  sorted: boolean;
  locked: boolean;
}

export function useBoardMoves({ databaseId, column, groups, sorted, locked }: BoardMovesInput) {
  return (rowId: number, fromKey: string, toKey: string, slot: number) => {
    const { databases, setCell, moveRow } = useDatabaseStore.getState();
    const allRows = databases[databaseId]?.snapshot?.rows ?? [];
    const plan = planDrop({ column, groups, allRows, rowId, fromKey, toKey, slot, sorted, canReorder: !locked });
    if (!plan) return;
    if (plan.value !== undefined) setCell(databaseId, rowId, column.ref, plan.value);
    if (plan.moveTo !== undefined) void moveRow(databaseId, rowId, plan.moveTo);
  };
}
