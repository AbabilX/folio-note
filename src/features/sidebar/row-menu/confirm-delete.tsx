interface ConfirmDeleteProps {
  title: string;
  hasInside: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDelete({ title, hasInside, onCancel, onConfirm }: ConfirmDeleteProps) {
  return (
    <div className="sb-confirm">
      <p className="sb-confirm-text">
        Delete <strong>{title || "Untitled"}</strong>
        {hasInside ? " and everything inside it?" : "?"}
      </p>
      <div className="sb-confirm-actions">
        <button className="sb-confirm-cancel" onClick={onCancel}>Cancel</button>
        <button className="sb-confirm-delete" onClick={onConfirm} autoFocus>Delete</button>
      </div>
    </div>
  );
}
