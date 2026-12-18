import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { DialogRow } from "../../components/center-dialog";
import type { TreeNode } from "../../lib/types";
import { lastEditedLabel } from "../page-menu/model/relative-time";
import { NodeIcon } from "../sidebar/icons";
import { rowIcon } from "../sidebar/tree-row/row-icon";

interface TrashRowProps {
  node: TreeNode;
  from: string;
  onRestore: () => void;
  onDelete: () => void;
}

export function TrashRow({ node, from, onRestore, onDelete }: TrashRowProps) {
  const [confirming, setConfirming] = useState(false);
  const title = node.title || "Untitled";

  if (confirming) {
    return (
      <DialogRow
        title={`Delete "${title}" forever?`}
        subtitle="This cannot be undone."
        trailing={
          <>
            <button className="cd-button" onClick={() => setConfirming(false)}>Cancel</button>
            <button className="cd-button cd-button-danger" autoFocus onClick={onDelete}>Delete forever</button>
          </>
        }
      />
    );
  }

  return (
    <DialogRow
      icon={<NodeIcon icon={rowIcon(node, false)} />}
      title={title}
      subtitle={`From ${from} · deleted ${lastEditedLabel(node.trashed_at ?? 0, Date.now())}`}
      trailing={
        <>
          <button className="cd-button" onClick={onRestore}>Restore</button>
          <button
            className="cd-icon-button cd-icon-button-danger"
            title="Delete forever"
            aria-label={`Delete ${title} forever`}
            onClick={() => setConfirming(true)}
          >
            <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.7} />
          </button>
        </>
      }
    />
  );
}
