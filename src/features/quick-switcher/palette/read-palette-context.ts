import { useFileMapStore } from "../../../stores/file-map-store";
import { usePanesStore } from "../../../stores/panes-store";
import { useTasksPageStore } from "../../../stores/tasks-page-store";
import { useTreeStore } from "../../../stores/tree-store";
import { useLockStore } from "../../app-lock/lock-store";
import type { PaletteContext } from "./palette-command";

function shownPage() {
  if (useTasksPageStore.getState().open || useFileMapStore.getState().open) return null;
  const { nodes, selectedId } = useTreeStore.getState();
  return nodes.find((node) => node.id === selectedId && node.kind === "page") ?? null;
}

export function readPaletteContext(): PaletteContext {
  return {
    spaceId: useTreeStore.getState().spaceId,
    page: shownPage(),
    lockEnabled: useLockStore.getState().enabled,
    sideOpen: usePanesStore.getState().sideOpen,
    findOpen: typeof document !== "undefined" && document.querySelector(".find-bar") !== null,
  };
}
