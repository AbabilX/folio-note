import type { TreeNode } from "../../lib/types";
import { useTreeStore } from "../../stores/tree-store";
import { openBeside } from "../page-menu";
import { folderChain } from "./model/folder-chain";

function revealFolder(folder: TreeNode) {
  const { nodes, openFolders } = useTreeStore.getState();
  const wanted = folderChain(nodes, folder);
  useTreeStore.setState({ openFolders: [...new Set([...openFolders, ...wanted])] });
}

export function openNode(node: TreeNode, beside: boolean) {
  if (node.kind === "folder") return revealFolder(node);
  if (beside || node.kind === "file") return openBeside(node);
  useTreeStore.getState().select(node.id);
}
