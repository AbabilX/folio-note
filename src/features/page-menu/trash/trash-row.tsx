import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowTurnBackwardIcon, Delete02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import type { TreeNode } from "../../../lib/types";
import { lastEditedLabel } from "../model/relative-time";

interface TrashRowProps {
  node: TreeNode;
  onRestore: () => void;
  onDelete: () => void;
}

export function TrashRow({ node, onRestore, onDelete }: TrashRowProps) {
  const [confirming, setConfirming] = useState(false);
  const title = node.title || "Untitled";

  if (confirming) {
    return (
      <div className="pm-trash-confirm">
        <span>Delete <strong>{title}</strong> forever? This cannot be undone.</span>
        <div className="pm-trash-confirm-actions">
          <button className="pm-button" onClick={() => setConfirming(false)}>Cancel</button>
          <button className="pm-button pm-button-danger" autoFocus onClick={onDelete}>Delete forever</button>
        </div>
      </div>
    );
  }

  return (
    <div className="pm-trash-row">
      <span className="pm-trash-icon">{node.icon}</span>
      <span className="pm-trash-text">
        <span className="pm-trash-title">{title}</span>
        <span className="pm-trash-when">Trashed {lastEditedLabel(node.trashed_at ?? 0, Date.now())}</span>
      </span>
      <button className="pm-trash-action" title="Restore" onClick={onRestore}>
        <HugeiconsIcon icon={ArrowTurnBackwardIcon} size={15} strokeWidth={1.7} />
      </button>
      <button className="pm-trash-action pm-trash-delete" title="Delete forever" onClick={() => setConfirming(true)}>
        <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.7} />
      </button>
    </div>
  );
}
