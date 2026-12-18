import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { useLayoutStore } from "../../stores/layout-store";

export function useLayoutShortcuts() {
  const toggle = useLayoutStore((state) => state.toggle);
  useShortcut("toggle-sidebar", () => toggle("left"));
  useShortcut("toggle-agent-panel", () => toggle("right"));
}
