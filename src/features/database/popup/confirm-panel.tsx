import { useEffect, useRef } from "react";

interface ConfirmPanelProps {
  question: string;
  detail: string;
  confirm: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmPanel({ question, detail, confirm, onConfirm, onCancel }: ConfirmPanelProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => cancelRef.current?.focus({ preventScroll: true }), []);

  return (
    <div className="db-confirm">
      <p className="db-confirm-question">{question}</p>
      <p className="db-confirm-detail">{detail}</p>
      <div className="db-confirm-buttons">
        <button type="button" ref={cancelRef} className="db-button" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="db-button db-button-danger" onClick={onConfirm}>
          {confirm}
        </button>
      </div>
    </div>
  );
}
