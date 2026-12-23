import type { ReactNode } from "react";

interface ValueChipProps {
  label: string;
  locked: boolean;
  onEdit: (trigger: HTMLElement) => void;
  children: ReactNode;
}

export function ValueChip({ label, locked, onEdit, children }: ValueChipProps) {
  if (locked) return <span className="prop-chip">{children}</span>;
  return (
    <button type="button" className="prop-chip" aria-label={label} aria-haspopup="dialog" onClick={(event) => onEdit(event.currentTarget)}>
      {children}
    </button>
  );
}
