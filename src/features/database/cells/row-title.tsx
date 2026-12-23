import { Note01Icon, SquareLock02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { TreeNode } from "../../../lib/types";
import { shownTitle } from "../../editor/page-title/blank-title";
import { iconFromValue, NodeIcon } from "../../node-icon";

export function RowTitle({ node }: { node: TreeNode }) {
  const title = shownTitle(node.title);
  return (
    <>
      <span className="db-row-icon">
        <NodeIcon icon={iconFromValue(node.icon, Note01Icon)} size={16} emojiClassName="db-row-emoji" />
      </span>
      <span className={`db-text db-title${title ? "" : " db-title-blank"}`} title={title || undefined}>
        {title || "Untitled"}
      </span>
      {node.locked && (
        <span className="db-row-lock" title="Locked">
          <HugeiconsIcon icon={SquareLock02Icon} size={12} strokeWidth={1.8} aria-label="Locked" />
        </span>
      )}
    </>
  );
}
