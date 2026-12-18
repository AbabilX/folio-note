import { useEffect } from "react";
import { usePanesStore } from "../../../stores/panes-store";
import { useTreeStore } from "../../../stores/tree-store";

export function useUniqueMainPage() {
  const selectedId = useTreeStore((state) => state.selectedId);

  useEffect(() => {
    if (selectedId !== null) usePanesStore.getState().closePage(selectedId);
  }, [selectedId]);
}
