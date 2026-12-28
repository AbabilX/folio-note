import { HugeiconsIcon } from "@hugeicons/react";
import { Link01Icon, Share08Icon, SquareLock01Icon, StarIcon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { copyLink } from "../../page-menu/actions/copy-actions";
import { exactTime, lastEditedLabel } from "../../page-menu/model/relative-time";
import { useShareStore } from "../../share";
import { hasUnsavedChanges, type SaveStatus } from "../hooks/save-scheduler";
import { saveLabel } from "./save-label";
import { useEditedAt } from "./use-edited-at";
import { LiquidFill } from "../../../components/liquid-fill";

interface HeaderButtonsProps {
  node: TreeNode;
  status: SaveStatus;
}

function editedText(editedAt: number, status: SaveStatus) {
  return hasUnsavedChanges(status) ? saveLabel(status) : `Edited ${lastEditedLabel(editedAt, Date.now())}`;
}

export function HeaderButtons({ node, status }: HeaderButtonsProps) {
  const favorite = node.favorite_at !== null;
  const canShare = useShareStore((state) => state.available);
  const editedAt = useEditedAt(node.updated_at, status);

  return (
    <>
      {node.locked && (
        <span className="ph-locked" title="This page is locked">
          <HugeiconsIcon icon={SquareLock01Icon} size={13} strokeWidth={1.8} />
          Locked
        </span>
      )}
      <span className="ph-edited" data-status={status} title={exactTime(editedAt)}>
        {(status === "pending" || status === "saving") && <LiquidFill size="xs" label="Saving page" />}
        {editedText(editedAt, status)}
      </span>
      {canShare && (
        <button className="page-action page-action-icon" title="Share by link" onClick={() => void useShareStore.getState().open(node)}>
          <HugeiconsIcon icon={Share08Icon} size={16} strokeWidth={1.7} />
        </button>
      )}
      <button className="page-action page-action-icon" title="Copy link" onClick={() => copyLink(node)}>
        <HugeiconsIcon icon={Link01Icon} size={16} strokeWidth={1.7} />
      </button>
      <button
        className={`page-action page-action-icon${favorite ? " ph-star-on" : ""}`}
        title={favorite ? "Remove from Favorites" : "Add to Favorites"}
        aria-pressed={favorite}
        onClick={() => useTreeStore.getState().setFavorite(node.id, !favorite)}
      >
        <HugeiconsIcon icon={StarIcon} size={16} strokeWidth={1.7} />
      </button>
    </>
  );
}
