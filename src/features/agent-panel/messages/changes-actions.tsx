import { Tick02Icon, Undo02Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { LiquidFill } from "../../../components/liquid-fill";
import { IconButton } from "../shared/icon-button";

interface ChangesActionsProps {
  busy: boolean;
  onRevertAll: () => void;
  onKeepAll: () => void;
  /** Absent when every change is a trashed item, which cannot be opened. */
  onReview?: () => void;
}

/** Icons, not words: the panel can be too narrow for three labels on one line. */
export function ChangesActions({ busy, onRevertAll, onKeepAll, onReview }: ChangesActionsProps) {
  return (
    <div className="ap-changes-actions">
      {busy && <LiquidFill size="xs" label="Reverting" />}
      <IconButton icon={Undo02Icon} title="Revert all" disabled={busy} onClick={onRevertAll} />
      <IconButton icon={Tick02Icon} title="Keep all" disabled={busy} onClick={onKeepAll} />
      {onReview && <IconButton icon={ViewIcon} title="Review" disabled={busy} onClick={onReview} />}
    </div>
  );
}
