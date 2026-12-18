import { Folder01Icon, FolderOpenIcon, Note01Icon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../../lib/types";
import { iconFromValue, type NodeIconShape } from "../../node-icon/model/parse-icon";
import { iconForKind, kindFromName } from "../../viewers/file-info/file-info";

export type RowIcon = NodeIconShape;

export function rowIcon(node: TreeNode, isOpen: boolean): RowIcon {
  if (node.kind === "file") return { icon: iconForKind(kindFromName(node.title)) };
  if (node.kind === "folder") return iconFromValue(node.icon, isOpen ? FolderOpenIcon : Folder01Icon);
  return iconFromValue(node.icon, Note01Icon);
}
