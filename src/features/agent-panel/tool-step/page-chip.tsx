import type { MouseEvent } from "react";
import type { TreeNode } from "../../../lib/types";
import { openMentionedPage } from "../../editor/page-mention/open-mentioned-page";
import { TreeNodeIcon } from "../../sidebar/tree-row/tree-node-icon";

interface PageChipProps {
  text: string;
  node?: TreeNode;
}

function canOpen(node: TreeNode | undefined): node is TreeNode {
  return node !== undefined && node.kind === "page" && node.trashed_at === null;
}

export function PageChip({ text, node }: PageChipProps) {
  const icon = node ? <TreeNodeIcon node={node} size={12} strokeWidth={1.7} emojiClassName="ap-step-chip-emoji" /> : null;

  if (!canOpen(node)) {
    return (
      <span className="ap-step-chip" title={text}>
        {icon}
        <span className="ap-step-chip-text">{text}</span>
      </span>
    );
  }

  function open(event: MouseEvent) {
    if (node) openMentionedPage(node.id, event.metaKey || event.ctrlKey);
  }

  return (
    <button type="button" className="ap-step-chip ap-step-chip-link" title={`Open ${text} (⌘-click opens beside)`} onClick={open}>
      {icon}
      <span className="ap-step-chip-text">{text}</span>
    </button>
  );
}
