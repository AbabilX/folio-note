import { useShortcut } from "../../../lib/shortcuts/use-shortcut";
import { useTreeStore } from "../../../stores/tree-store";
import { duplicatesBlocks } from "../../editor/block-selection/duplicate-key";
import { runAction } from "../actions/run-action";
import type { MenuAction } from "../model/menu-items";
import { shortcutTarget } from "./shortcut-target";

function runOnSelectedPage(action: MenuAction) {
  const tree = useTreeStore.getState();
  const node = shortcutTarget(tree.nodes, tree, action);
  if (!node) return false;
  runAction(action, node);
}

export function useMenuShortcuts() {
  useShortcut("duplicate-page", (event) => (duplicatesBlocks(event) ? false : runOnSelectedPage("duplicate")));
  useShortcut("rename-page", () => runOnSelectedPage("rename"));
  useShortcut("move-page", () => runOnSelectedPage("move"));
  useShortcut("open-page-in-tab", () => runOnSelectedPage("open-tab"));
  useShortcut("copy-page-link", () => runOnSelectedPage("copy-link"));
}
