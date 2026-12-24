import type { MouseEvent } from "react";

interface CoverButtonsProps {
  repositioning: boolean;
  canReposition: boolean;
  onChange: (opener: HTMLElement) => void;
  onReposition: () => void;
  onRemove: () => void;
  onSave: () => void;
  onCancel: () => void;
}

export function CoverButtons({ repositioning, canReposition, onChange, onReposition, onRemove, onSave, onCancel }: CoverButtonsProps) {
  if (repositioning) {
    return (
      <div className="page-cover-buttons is-shown">
        <button type="button" onClick={onSave}>Save</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    );
  }
  return (
    <div className="page-cover-buttons">
      <button type="button" onClick={(event: MouseEvent<HTMLButtonElement>) => onChange(event.currentTarget)}>Change</button>
      {canReposition && <button type="button" onClick={onReposition}>Reposition</button>}
      <button type="button" onClick={onRemove}>Remove</button>
    </div>
  );
}
