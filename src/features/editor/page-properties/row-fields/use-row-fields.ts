import { useEffect, useState } from "react";
import { databases } from "../../../../lib/api-databases";
import type { RowFields } from "../../../../lib/types";
import { useToastStore } from "../../../../stores/toast-store";
import { useTreeStore } from "../../../../stores/tree-store";
import { useDatabaseIdsStore, useDatabaseStore } from "../../../database/store";
import { useLiveSyncStore } from "../../../live-sync";
import { useRowInTable } from "../use-row-in-table";
import { createRowFields } from "./create-row-fields";

function useMayBeRow(pageId: number): boolean {
  const node = useTreeStore((state) => state.nodes.find((found) => found.id === pageId));
  return useDatabaseIdsStore(({ ids }) => !node || (node.parent_id !== null && ids.has(node.parent_id)));
}

export function useRowFields(pageId: number) {
  const tick = useLiveSyncStore((state) => state.tick);
  const rowInTable = useRowInTable(pageId);
  const mayBeRow = useMayBeRow(pageId);
  const [fields, setFields] = useState<RowFields | null>(null);
  const [row] = useState(() =>
    createRowFields({
      pageId,
      calls: databases,
      onChange: setFields,
      onError: (error) => useToastStore.getState().show(String(error)),
      onSaved: () => useDatabaseStore.getState().reloadOpen(),
    }),
  );

  useEffect(() => {
    if (mayBeRow) void row.load();
  }, [row, mayBeRow, tick, rowInTable]);

  return { fields: mayBeRow ? fields : null, setValue: row.setValue, setOptions: row.setOptions };
}
