interface RevertWarningProps {
  message: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onAgentOnly?: () => void;
}

export function RevertWarning({ message, busy, onConfirm, onCancel, onAgentOnly }: RevertWarningProps) {
  return (
    <div className="ap-review-warn" role="alert">
      <span className="ap-review-warn-text">{message}</span>
      <div className="ap-review-warn-actions">
        {onAgentOnly && (
          <button type="button" className="ap-changes-btn" disabled={busy} onClick={onAgentOnly}>
            Revert agent blocks only
          </button>
        )}
        <button type="button" className="ap-changes-btn ap-review-danger" disabled={busy} onClick={onConfirm}>
          Revert anyway
        </button>
        <button type="button" className="ap-changes-btn" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
