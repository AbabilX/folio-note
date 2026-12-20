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
import { freshnessLabel } from "./review-freshness";
import { RevertWarning } from "./revert-warning";
import { LiquidFill } from "../../../components/liquid-fill";

interface PageReviewProps {
  item: TurnChangeItem;
  endedAt?: number;
  askRevert: boolean;
  onDone: () => void;
  onCancelAsk: () => void;
}

const EDITED_LATER =
  "You edited this page after the agent. Reverting the whole page brings back the version from before the agent, and your later edits will be lost.";

export function PageReview({ item, endedAt, askRevert, onDone, onCancelAsk }: PageReviewProps) {
  const [review, setReview] = useState<PageReviewData | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => {
    loadPageReview(item, endedAt)
      .then(setReview)
      .catch(() => setReview(null));
  }, [item, endedAt]);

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

  if (review === undefined) return <div className="ap-review-note"><LiquidFill size="xs" label="Loading changes" />Loading changes…</div>;
  if (review === null) return <div className="ap-review-note">The agent's changes to this page can't be shown.</div>;

  const current = review;
  const agentOnly = current.userEdited && canRevertOnCurrent(current, current.hunks);
  const fresh = current.freshness === "fresh";
  const showWarning = askRevert && current.userEdited && fresh;

  return (
    <div className="ap-review">
      {!fresh && <div className="ap-review-note">{freshnessLabel(current.freshness)}</div>}
      {fresh && current.userEdited && !showWarning && <div className="ap-review-note">You edited this page after the agent.</div>}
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
          status={fresh ? hunkStatus(hunk, current.before, current.after, current.current) : { state: "reverted" }}
          busy={busy}
          onRevert={() => void run(() => revertSomeHunks(current, [hunk]), false)}
        />
      ))}
      {current.hunks.length === 0 && <div className="ap-review-note">No changes left on this page.</div>}
    </div>
  );
}
