import type { TreeNode } from "../../../lib/types";
import { iconForKind, kindFromName } from "../../viewers/file-info/file-info";

export function rowIcon(node: TreeNode, isOpen: boolean): string {
  if (node.kind === "file") return iconForKind(kindFromName(node.title));
  if (node.icon) return node.icon;
  if (node.kind === "folder") return isOpen ? "📂" : "📁";
  return "📄";
}
