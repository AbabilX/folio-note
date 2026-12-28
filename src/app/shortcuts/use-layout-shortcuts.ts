import { matchesCombo } from "../../lib/shortcuts/combo";
import { IS_MAC } from "../../lib/shortcuts/platform";
import { isTypingTarget } from "../../lib/shortcuts/typing-target";
import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { useAgentContextStore } from "../../stores/agent-context-store";
import { useFileMapStore } from "../../stores/file-map-store";
import { useLayoutStore } from "../../stores/layout-store";
import { useTasksPageStore } from "../../stores/tasks-page-store";
import { isModalOpen } from "../../features/new-item/create-new-item";

export function useLayoutShortcuts() {
  const toggle = useLayoutStore((state) => state.toggle);
  useShortcut("toggle-sidebar", (event) => {
    if (isModalOpen() || (matchesCombo(event, "Mod+B", IS_MAC) && isTypingTarget(event.target))) return false;
    if (!event.repeat) toggle("left");
  });
  useShortcut("toggle-agent-panel", (event) => {
    if (isModalOpen()) return false;
    if (event.repeat) return;
    if (!useLayoutStore.getState().rightOpen) toggle("right");
    useAgentContextStore.getState().requestFocus();
  });
  useShortcut("toggle-file-map", () => useFileMapStore.getState().toggleMap());
  useShortcut("toggle-tasks", () => useTasksPageStore.getState().toggleTasks());
}
