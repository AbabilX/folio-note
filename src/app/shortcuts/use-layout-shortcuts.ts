import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { useFileMapStore } from "../../stores/file-map-store";
import { useLayoutStore } from "../../stores/layout-store";
import { useTasksPageStore } from "../../stores/tasks-page-store";

export function useLayoutShortcuts() {
  const toggle = useLayoutStore((state) => state.toggle);
  useShortcut("toggle-sidebar", () => toggle("left"));
  useShortcut("toggle-agent-panel", () => toggle("right"));
  useShortcut("toggle-file-map", () => useFileMapStore.getState().toggleMap());
  useShortcut("toggle-tasks", () => useTasksPageStore.getState().toggleTasks());
}
