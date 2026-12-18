import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowRight01Icon, File01Icon, Folder01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useAgentStore } from "../../../stores/agent-store";
import { useTreeStore } from "../../../stores/tree-store";
import { reviewChangedItem, undoTurnChanges } from "../model/changes-actions";
import { collectTurnChanges, type ChangeAction, type TurnChangeItem } from "../model/changes-model";
import "./edit-diff.css";
import "./changes-bar.css";

const ACTION_LABEL: Record<ChangeAction, string> = {
  created: "Created",
  edited: "Edited",
  renamed: "Renamed",
  moved: "Moved",
  trashed: "Trashed",
  restored: "Restored",
};

function itemIcon(kind: TurnChangeItem["kind"]) {
  if (kind === "folder") return Folder01Icon;
  if (kind === "file") return File01Icon;
  return Note01Icon;
}

function summaryLabel(items: TurnChangeItem[]): string {
  const count = items.length;
  const allPages = items.every((item) => item.kind === "page");
  if (allPages) return `${count} ${count === 1 ? "Page" : "Pages"}`;
  return `${count} ${count === 1 ? "Change" : "Changes"}`;
}

export function ChangesBar() {
  const messages = useAgentStore((state) => state.thread.messages);
  const nodes = useTreeStore((state) => state.nodes);
  const [dismissedReplyId, setDismissedReplyId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const summary = collectTurnChanges(messages, (id) => nodes.find((node) => node.id === id)?.title);
  if (!summary || summary.replyId === dismissedReplyId) return null;

  const firstReviewable = summary.items.find((item) => !item.trashed) ?? null;

  async function onUndo() {
    if (busy || !summary) return;
    setBusy(true);
    const ok = await undoTurnChanges(summary.undoSteps);
    setBusy(false);
    if (ok) setDismissedReplyId(summary.replyId);
  }

  return (
    <div className="ap-changes-bar">
      <div className="ap-changes-head">
        <button type="button" className="ap-changes-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <HugeiconsIcon icon={open ? ArrowDown01Icon : ArrowRight01Icon} size={12} strokeWidth={2} />
          <span>{summaryLabel(summary.items)}</span>
        </button>
        <div className="ap-changes-actions">
          <button type="button" className="ap-changes-btn" disabled={busy} onClick={() => void onUndo()}>
            {busy ? "Undoing…" : "Undo"}
          </button>
          <button type="button" className="ap-changes-btn" disabled={busy} onClick={() => setDismissedReplyId(summary.replyId)}>
            Keep
          </button>
          {firstReviewable && (
            <button
              type="button"
              className="ap-changes-btn ap-changes-btn-primary"
              disabled={busy}
              onClick={() => void reviewChangedItem(firstReviewable)}
            >
              Review
            </button>
          )}
        </div>
      </div>
      {open && (
        <div className="ap-changes-list">
          {summary.items.map((item) => (
            <button
              key={item.nodeId}
              type="button"
              className="ap-changes-row"
              disabled={item.trashed}
              onClick={() => void reviewChangedItem(item)}
            >
              <HugeiconsIcon className="ap-diff-icon" icon={itemIcon(item.kind)} size={13} strokeWidth={1.8} />
              <span className="ap-changes-name">{item.title}</span>
              {item.added > 0 && <span className="ap-diff-add">+{item.added}</span>}
              {item.removed > 0 && <span className="ap-diff-del">-{item.removed}</span>}
              {item.added === 0 && item.removed === 0 && (
                <span className={`ap-changes-tag${item.trashed ? " ap-changes-tag-trash" : ""}`}>
                  {ACTION_LABEL[item.action]}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
