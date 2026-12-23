import type { NewRowGroup } from "../../model/new-row-values";
import { openRowBeside } from "../../rows/row-actions";
import { useDatabaseStore } from "../../store";
import type { DatabaseViewProps } from "../view-props";

export async function addAndOpen({ databaseId, onNewRow }: Pick<DatabaseViewProps, "databaseId" | "onNewRow">, group?: NewRowGroup) {
  const rowId = await onNewRow(group);
  if (rowId === null) return;
  const row = useDatabaseStore.getState().databases[databaseId]?.snapshot?.rows.find(({ node }) => node.id === rowId);
  if (row) openRowBeside(row);
}
