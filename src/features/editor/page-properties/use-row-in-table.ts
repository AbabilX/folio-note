import type { DatabaseRow } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useDatabaseStore } from "../../database/store";
import type { DatabaseStore } from "../../database/store/database-store";

export function rowInTable({ databases }: Pick<DatabaseStore, "databases">, databaseId: number | null, pageId: number): DatabaseRow | null {
  const rows = databaseId === null ? undefined : databases[databaseId]?.snapshot?.rows;
  return rows?.find((row) => row.node.id === pageId) ?? null;
}

export function useRowInTable(pageId: number): DatabaseRow | null {
  const parentId = useTreeStore((state) => state.nodes.find((node) => node.id === pageId)?.parent_id ?? null);
  return useDatabaseStore((state) => rowInTable(state, parentId, pageId));
}
