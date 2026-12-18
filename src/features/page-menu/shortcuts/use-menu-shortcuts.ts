import { useShortcut } from "../../../lib/shortcuts/use-shortcut";
import { useTreeStore } from "../../../stores/tree-store";
import { runAction } from "../actions/run-action";
import type { MenuAction } from "../model/menu-items";

function runOnSelectedPage(action: MenuAction) {
  const tree = useTreeStore.getState();
  const node = tree.nodes.find((item) => item.id === tree.selectedId);
  if (!node) return false;
  runAction(action, node);
}

export function useMenuShortcuts() {
  useShortcut("duplicate-page", () => runOnSelectedPage("duplicate"));
  useShortcut("rename-page", () => runOnSelectedPage("rename"));
  useShortcut("move-page", () => runOnSelectedPage("move"));
  useShortcut("open-page-in-tab", () => runOnSelectedPage("open-tab"));
  useShortcut("copy-page-link", () => runOnSelectedPage("copy-link"));
}
