import { usePanesStore } from "../../../stores/panes-store";
import { useTreeStore } from "../../../stores/tree-store";
import type { PageTree } from "./notes-with-tree";

export const pageTree: PageTree = {
  reload: () => {
    const { spaceId, load } = useTreeStore.getState();
    if (spaceId !== null) load(spaceId).catch(() => undefined);
  },
  replace: (node) => useTreeStore.getState().replace(node),
  closePage: (nodeId) => {
    usePanesStore.getState().closePage(nodeId);
    if (useTreeStore.getState().selectedId === nodeId) useTreeStore.getState().select(null);
  },
};
