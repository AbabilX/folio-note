import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowRight01Icon, File01Icon, Folder01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useAgentReviewStore } from "../../../stores/agent-review-store";
import { useToastStore } from "../../../stores/toast-store";
import { reviewChangedItem } from "../model/changes-actions";
import type { ChangeAction, TurnChangeItem, UndoStep } from "../model/changes-model";
import { PageReview } from "./page-review";
import { isBodyEdit, loadPageReview, revertItems, revertWholePage } from "./review-actions";
import { freshnessLabel, type Freshness } from "./review-freshness";

const ACTION_LABEL: Record<ChangeAction, string> = {
  created: "Created",
  edited: "Edited",
  renamed: "Renamed",
  moved: "Moved",
  trashed: "Trashed",
  restored: "Restored",
  icon: "Icon changed",
  pinned: "Pinned",
  unpinned: "Unpinned",
};

function itemIcon(kind: TurnChangeItem["kind"]) {
  if (kind === "folder") return Folder01Icon;
  if (kind === "file") return File01Icon;
  return Note01Icon;
}

interface ChangesRowProps {
  replyId: string;
  item: TurnChangeItem;
  steps: UndoStep[];
  endedAt?: number;
}

export function ChangesRow({ replyId, item, steps, endedAt }: ChangesRowProps) {
  const markReviewed = useAgentReviewStore((state) => state.markReviewed);
  const [open, setOpen] = useState(false);
  const [askRevert, setAskRevert] = useState(false);
  const [busy, setBusy] = useState(false);
  const [freshness, setFreshness] = useState<Freshness>("fresh");
  const diffable = isBodyEdit(item);
  const done = () => markReviewed(replyId, [item.nodeId]);
  const reverted = () => markReviewed(replyId, [item.nodeId], "reverted");
  const staleLabel = freshnessLabel(freshness);

  const itemRef = useRef(item);
  itemRef.current = item;
  const itemKey = `${item.nodeId}:${item.tools.join(",")}`;

  useEffect(() => {
    if (!diffable) return;
    loadPageReview(itemRef.current, endedAt)
      .then((review) => setFreshness(review?.freshness ?? "fresh"))
      .catch(() => undefined);
  }, [itemKey, endedAt, diffable]);

  async function revertPage(): Promise<boolean> {
    const review = await loadPageReview(item, endedAt);
    if (!review) return revertItems([item], steps, endedAt);
    if (review.freshness !== "fresh") {
      setFreshness(review.freshness);
      return false;
    }
    if (review.userEdited) {
      setOpen(true);
      setAskRevert(true);
      return false;
    }
    await revertWholePage(review);
    return true;
  }

  async function onRevert() {
    setBusy(true);
    try {
      const ok = diffable ? await revertPage() : await revertItems([item], steps, endedAt);
      if (ok) reverted();
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
    setBusy(false);
  }

  return (
    <div className="ap-review-item">
      <div className="ap-review-row">
        {diffable ? (
          <button type="button" className="ap-review-chevron" aria-expanded={open} aria-label="Show changes" onClick={() => setOpen(!open)}>
            <HugeiconsIcon icon={open ? ArrowDown01Icon : ArrowRight01Icon} size={12} strokeWidth={2} />
          </button>
        ) : (
          <span className="ap-review-chevron" />
        )}
        <button type="button" className="ap-changes-row" disabled={item.trashed} onClick={() => void reviewChangedItem(item)}>
          <HugeiconsIcon className="ap-diff-icon" icon={itemIcon(item.kind)} size={13} strokeWidth={1.8} />
          <span className="ap-changes-name">{item.title}</span>
          {item.added > 0 && <span className="ap-diff-add">+{item.added}</span>}
          {item.removed > 0 && <span className="ap-diff-del">-{item.removed}</span>}
          {item.added === 0 && item.removed === 0 && (
            <span className={`ap-changes-tag${item.trashed ? " ap-changes-tag-trash" : ""}`}>{ACTION_LABEL[item.action]}</span>
          )}
        </button>
        {staleLabel ? (
          <span className="ap-changes-tag" title={staleLabel}>{staleLabel}</span>
        ) : (
          <button type="button" className="ap-review-mini" disabled={busy} onClick={() => void onRevert()}>
            Revert
          </button>
        )}
        <button type="button" className="ap-review-mini" disabled={busy} onClick={done}>
          Keep
        </button>
      </div>
      {open && (
        <PageReview item={item} endedAt={endedAt} askRevert={askRevert} onDone={reverted} onCancelAsk={() => setAskRevert(false)} />
      )}
    </div>
  );
}
