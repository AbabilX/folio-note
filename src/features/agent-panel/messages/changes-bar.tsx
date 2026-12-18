import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowRight01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useAgentStore } from "../../../stores/agent-store";
import { useTreeStore } from "../../../stores/tree-store";
import { reviewEditedPage, undoEditedPages } from "../model/changes-actions";
import { collectEditedPages } from "../model/edit-card";
import "./edit-diff.css";

export function ChangesBar() {
  const messages = useAgentStore((state) => state.thread.messages);
  const nodes = useTreeStore((state) => state.nodes);
  const [dismissedReplyId, setDismissedReplyId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const summary = collectEditedPages(messages, (id) => nodes.find((node) => node.id === id)?.title);
  if (!summary || summary.replyId === dismissedReplyId) return null;

  const count = summary.pages.length;
  const label = `${count} ${count === 1 ? "Page" : "Pages"}`;

  async function onUndo() {
    if (busy || !summary) return;
    setBusy(true);
    const ok = await undoEditedPages(summary.pages);
    setBusy(false);
    if (ok) setDismissedReplyId(summary.replyId);
  }

  return (
    <div className="ap-changes-bar">
      <div className="ap-changes-head">
        <button type="button" className="ap-changes-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <HugeiconsIcon icon={open ? ArrowDown01Icon : ArrowRight01Icon} size={12} strokeWidth={2} />
          <span>{label}</span>
        </button>
        <div className="ap-changes-actions">
          <button type="button" className="ap-changes-btn" disabled={busy} onClick={() => void onUndo()}>
            {busy ? "Undoing…" : "Undo"}
          </button>
          <button type="button" className="ap-changes-btn" disabled={busy} onClick={() => setDismissedReplyId(summary.replyId)}>
            Keep
          </button>
          <button
            type="button"
            className="ap-changes-btn ap-changes-btn-primary"
            disabled={busy}
            onClick={() => reviewEditedPage(summary.pages[0].pageId)}
          >
            Review
          </button>
        </div>
      </div>
      {open && (
        <div className="ap-changes-list">
          {summary.pages.map((page) => (
            <button key={page.pageId} type="button" className="ap-changes-row" onClick={() => reviewEditedPage(page.pageId)}>
              <HugeiconsIcon className="ap-diff-icon" icon={Note01Icon} size={13} strokeWidth={1.8} />
              <span className="ap-changes-name">{page.title}</span>
              {page.added > 0 && <span className="ap-diff-add">+{page.added}</span>}
              {page.removed > 0 && <span className="ap-diff-del">-{page.removed}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
