import { useEffect } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { useDatabaseIdsStore } from ".";

export function useLoadDatabaseIds() {
  const pageCount = useTreeStore((state) => state.nodes.length);

  useEffect(() => {
    void useDatabaseIdsStore.getState().load();
  }, [pageCount]);
}
