import type { TreeNode } from "../../../lib/types";

export interface SwitcherItem {
  node: TreeNode;
  path: string;
  snippet?: string;
}
