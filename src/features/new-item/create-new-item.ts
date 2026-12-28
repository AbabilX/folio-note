import type { NodeKind } from "../../lib/types";
import { useLayoutStore } from "../../stores/layout-store";
import { useTreeStore } from "../../stores/tree-store";
import { focusOpenPageTitle } from "../page-menu/actions/focus-title";
import { folderChain } from "../quick-switcher/model/folder-chain";
import { newItemParent } from "./model/new-item-parent";

const FOCUS_TRIES = 20;

export function isModalOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null;
}

function focusTitleSoon(triesLeft = FOCUS_TRIES) {
  requestAnimationFrame(() => {
    if (!focusOpenPageTitle() && triesLeft > 0) focusTitleSoon(triesLeft - 1);
  });
}

function showSidebar() {
  const layout = useLayoutStore.getState();
  if (!layout.leftOpen) layout.toggle("left");
}

export async function createNewItem(kind: Extract<NodeKind, "page" | "folder">) {
  const tree = useTreeStore.getState();
  const parentId = newItemParent(tree.nodes, tree.targetId);
  const node = await tree.create(parentId, kind, kind === "page" ? "Untitled" : "New folder");
  if (!node) return;
  if (kind === "page") return focusTitleSoon();
  showSidebar();
  useTreeStore.setState(({ nodes, openFolders }) => ({
    openFolders: [...new Set([...openFolders, ...folderChain(nodes, node).slice(1)])],
    renamingId: node.id,
  }));
}
