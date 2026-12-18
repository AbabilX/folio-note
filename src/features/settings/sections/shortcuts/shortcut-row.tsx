import { HugeiconsIcon } from "@hugeicons/react";
import { Undo02Icon } from "@hugeicons/core-free-icons";
import { findAction, type ShortcutAction } from "../../../../lib/shortcuts/actions";
import { Row } from "../../rows/row";
import { ComboKeys } from "./combo-keys";
import type { EditorNotice } from "./use-shortcut-editor";

interface ShortcutRowProps {
  action: ShortcutAction;
  combo: string | null;
  changed: boolean;
  editing: boolean;
  notice: EditorNotice | null;
  onStart: () => void;
  onCancel: () => void;
  onReset: () => void;
  onReplace: () => void;
}

function chipContent(combo: string | null, editing: boolean) {
  if (editing) return <span className="sc-chip-prompt">Press new shortcut…</span>;
  if (!combo) return <span className="sc-chip-empty">Not set</span>;
  return <ComboKeys combo={combo} />;
}

function NoticeLine({ notice, onReplace, onCancel }: { notice: EditorNotice; onReplace: () => void; onCancel: () => void }) {
  if (notice.kind === "refused") return <div className="sc-notice sc-notice-refused">{notice.message}</div>;
  return (
    <div className="sc-notice">
      <span>Already used by {findAction(notice.otherId)?.label} — Replace?</span>
      <button className="st-button" onClick={onReplace}>
        Replace
      </button>
      <button className="st-button" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}

export function ShortcutRow({ action, combo, changed, editing, notice, onStart, onCancel, onReset, onReplace }: ShortcutRowProps) {
  return (
    <div className="sc-item">
      <Row label={action.label}>
        <div className="sc-control">
          {changed && !editing && (
            <button className="sc-reset" title="Reset to default" aria-label={`Reset ${action.label}`} onClick={onReset}>
              <HugeiconsIcon icon={Undo02Icon} size={14} strokeWidth={1.8} />
            </button>
          )}
          <button
            className={`sc-chip${editing ? " sc-chip-recording" : ""}`}
            aria-label={`Change shortcut for ${action.label}`}
            onClick={editing ? onCancel : onStart}
            onBlur={editing ? onCancel : undefined}
          >
            {chipContent(combo, editing)}
          </button>
        </div>
      </Row>
      {notice && <NoticeLine notice={notice} onReplace={onReplace} onCancel={onCancel} />}
    </div>
  );
}
