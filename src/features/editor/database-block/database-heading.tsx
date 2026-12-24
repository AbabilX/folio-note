import { ArrowUpRight01Icon, LayoutTable01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { TreeNode } from "../../../lib/types";
import { TreeNodeIcon } from "../../sidebar/tree-row/tree-node-icon";
import { openDatabase } from "./open-database";

interface DatabaseHeadingProps {
  databaseId: number;
  node: TreeNode | null;
  title: string;
}

export function DatabaseHeading({ databaseId, node, title }: DatabaseHeadingProps) {
  const shown = (node ? node.title : title) || "Untitled";
  return (
    <button type="button" className="database-heading" title={`Open ${shown}`} onClick={(event) => void openDatabase(databaseId, event.metaKey || event.ctrlKey)}>
      <span className="database-heading-icon">
        {node ? <TreeNodeIcon node={node} size={18} emojiClassName="" /> : <HugeiconsIcon icon={LayoutTable01Icon} size={18} strokeWidth={1.5} aria-hidden="true" />}
      </span>
      <span className="database-heading-title" dir="auto">
        {shown}
      </span>
      <HugeiconsIcon className="database-heading-arrow" icon={ArrowUpRight01Icon} size={16} strokeWidth={1.7} aria-hidden="true" />
    </button>
  );
}
