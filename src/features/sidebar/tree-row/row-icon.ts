import { Folder01Icon, FolderOpenIcon, Note01Icon, LayoutTable01Icon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../../lib/types";
import { iconFromValue, type NodeIconShape } from "../../node-icon/model/parse-icon";
import { iconForKind, kindFromName } from "../../viewers/file-info/file-info";

export type RowIcon = NodeIconShape;

export function rowIcon(node: TreeNode, isOpen: boolean, isDatabase = false): RowIcon {
  if (node.kind === "file") return { icon: iconForKind(kindFromName(node.title)) };
  if (node.kind === "folder") return iconFromValue(node.icon, isOpen ? FolderOpenIcon : Folder01Icon);
  return iconFromValue(node.icon, isDatabase ? LayoutTable01Icon : Note01Icon);
}
