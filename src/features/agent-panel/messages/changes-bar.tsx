import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { useAgentReviewStore } from "../../../stores/agent-review-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useTreeStore } from "../../../stores/tree-store";
import { reviewChangedItem } from "../model/changes-actions";
import { collectTurnChanges, type TurnChangeItem } from "../model/changes-model";
import { ChangesRow } from "../review/changes-row";
import { pagesEditedAfterAgent, revertItems } from "../review/review-actions";
import { pendingItems } from "../review/review-state";
import { RevertWarning } from "../review/revert-warning";
import "./edit-diff.css";
import "./changes-bar.css";
import "../review/review.css";
import { LiquidFill } from "../../../components/liquid-fill";

function summaryLabel(items: TurnChangeItem[]): string {
  const count = items.length;
  const allPages = items.every((item) => item.kind === "page");
  if (allPages) return `${count} ${count === 1 ? "Page" : "Pages"}`;
  return `${count} ${count === 1 ? "Change" : "Changes"}`;
}

function editedLaterMessage(titles: string[]): string {
  return `You edited ${titles.map((title) => `"${title}"`).join(", ")} after the agent. Revert all brings back the versions from before the agent, and your later edits there will be lost.`;
}

export function ChangesBar() {
  const messages = useAgentStore((state) => state.thread.messages);
  const nodes = useTreeStore((state) => state.nodes);
  const reviewed = useAgentReviewStore((state) => state.reviewed);
  const markReviewed = useAgentReviewStore((state) => state.markReviewed);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editedTitles, setEditedTitles] = useState<string[]>([]);

  const summary = collectTurnChanges(messages, (id) => nodes.find((node) => node.id === id)?.title);
  const pending = summary ? pendingItems(summary.items, reviewed[summary.replyId] ?? []) : [];
  if (!summary || pending.length === 0) return null;

  const firstReviewable = pending.find((item) => !item.trashed) ?? null;
  const keepAll = () => markReviewed(summary.replyId, pending.map((item) => item.nodeId));
  const revertedAll = () => markReviewed(summary.replyId, pending.map((item) => item.nodeId), "reverted");

  async function revertAll() {
    setBusy(true);
    setEditedTitles([]);
    const ok = await revertItems(pending, summary?.undoSteps ?? [], summary?.endedAt);
    setBusy(false);
    if (ok) revertedAll();
  }

  async function onRevertAll() {
    if (busy) return;
    setBusy(true);
    const titles = await pagesEditedAfterAgent(pending, summary?.endedAt);
    setBusy(false);
    if (titles.length > 0) setEditedTitles(titles);
    else await revertAll();
  }

  return (
    <div className="ap-changes-bar">
      <div className="ap-changes-head">
        <button type="button" className="ap-changes-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <HugeiconsIcon icon={open ? ArrowDown01Icon : ArrowRight01Icon} size={12} strokeWidth={2} />
          <span>{summaryLabel(pending)}</span>
        </button>
        <div className="ap-changes-actions">
          <button type="button" className="ap-changes-btn" disabled={busy} onClick={() => void onRevertAll()}>
            {busy && <LiquidFill size="xs" label="Reverting" />}
            {busy ? "Reverting…" : "Revert all"}
          </button>
          <button type="button" className="ap-changes-btn" disabled={busy} onClick={keepAll}>
            Keep all
          </button>
          {firstReviewable && (
            <button
              type="button"
              className="ap-changes-btn ap-changes-btn-primary"
              disabled={busy}
              onClick={() => {
                setOpen(true);
                void reviewChangedItem(firstReviewable);
              }}
            >
              Review
            </button>
          )}
        </div>
      </div>
      {editedTitles.length > 0 && (
        <RevertWarning
          message={editedLaterMessage(editedTitles)}
          busy={busy}
          onConfirm={() => void revertAll()}
          onCancel={() => setEditedTitles([])}
        />
      )}
      {open && (
        <div className="ap-changes-list">
          {pending.map((item) => (
            <ChangesRow key={item.nodeId} replyId={summary.replyId} item={item} steps={summary.undoSteps} endedAt={summary.endedAt} />
          ))}
        </div>
      )}
    </div>
  );
}
