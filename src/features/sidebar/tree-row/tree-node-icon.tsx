import type { TreeNode } from "../../../lib/types";
import { useIsDatabase } from "../../database/store/use-is-database";
import { NodeIcon } from "../../node-icon";
import { rowIcon } from "./row-icon";

interface TreeNodeIconProps {
  node: TreeNode;
  isOpen?: boolean;
  size?: number;
  strokeWidth?: number;
  emojiClassName?: string;
}

export function TreeNodeIcon({ node, isOpen = false, ...look }: TreeNodeIconProps) {
  const isDatabase = useIsDatabase(node.id);
  return <NodeIcon icon={rowIcon(node, isOpen, isDatabase)} {...look} />;
}
