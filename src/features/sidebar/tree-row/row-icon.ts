import { Folder01Icon, FolderOpenIcon, Note01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { TreeNode } from "../../../lib/types";
import { iconForKind, kindFromName } from "../../viewers/file-info/file-info";

export type RowIcon = { emoji: string } | { icon: IconSvgElement };

export function rowIcon(node: TreeNode, isOpen: boolean): RowIcon {
  if (node.kind === "file") return { icon: iconForKind(kindFromName(node.title)) };
  if (node.icon) return { emoji: node.icon };
  if (node.kind === "folder") return { icon: isOpen ? FolderOpenIcon : Folder01Icon };
  return { icon: Note01Icon };
}
