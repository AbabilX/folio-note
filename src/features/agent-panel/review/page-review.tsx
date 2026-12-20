import { useCallback, useEffect, useState } from "react";
import { useToastStore } from "../../../stores/toast-store";
import type { TurnChangeItem } from "../model/changes-model";
import { HunkView } from "./hunk-view";
import { hunkStatus } from "./review-rebase";
import {
  canRevertOnCurrent,
  loadPageReview,
  revertSomeHunks,
  revertWholePage,
  type PageReview as PageReviewData,
} from "./review-actions";
import { RevertWarning } from "./revert-warning";

interface PageReviewProps {
  item: TurnChangeItem;
  askRevert: boolean;
  onDone: () => void;
  onCancelAsk: () => void;
}

const EDITED_LATER =
  "You edited this page after the agent. Reverting the whole page brings back the version from before the agent, and your later edits will be lost.";

export function PageReview({ item, askRevert, onDone, onCancelAsk }: PageReviewProps) {
  const [review, setReview] = useState<PageReviewData | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => {
    loadPageReview(item)
      .then(setReview)
      .catch(() => setReview(null));
  }, [item]);

  useEffect(reload, [reload]);

  async function run(action: () => Promise<void>, finished: boolean) {
    setBusy(true);
    try {
      await action();
      if (finished) onDone();
      else reload();
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
    setBusy(false);
  }

  if (review === undefined) return <div className="ap-review-note">Loading changes…</div>;
  if (review === null) return <div className="ap-review-note">The agent's changes to this page can't be shown.</div>;

  const current = review;
  const agentOnly = current.userEdited && canRevertOnCurrent(current, current.hunks);
  const showWarning = askRevert && current.userEdited;

  return (
    <div className="ap-review">
      {current.userEdited && !showWarning && <div className="ap-review-note">You edited this page after the agent.</div>}
      {showWarning && (
        <RevertWarning
          message={EDITED_LATER}
          busy={busy}
          onConfirm={() => void run(() => revertWholePage(current), true)}
          onCancel={onCancelAsk}
          onAgentOnly={agentOnly ? () => void run(() => revertSomeHunks(current, current.hunks), true) : undefined}
        />
      )}
      {current.hunks.map((hunk, index) => (
        <HunkView
          key={index}
          hunk={hunk}
          before={current.before}
          after={current.after}
          status={hunkStatus(hunk, current.before, current.after, current.current)}
          busy={busy}
          onRevert={() => void run(() => revertSomeHunks(current, [hunk]), false)}
        />
      ))}
      {current.hunks.length === 0 && <div className="ap-review-note">No changes left on this page.</div>}
    </div>
  );
}
