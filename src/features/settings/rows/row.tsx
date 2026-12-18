import type { ReactNode } from "react";

interface RowProps {
  label: string;
  description?: string;
  disabled?: boolean;
  children?: ReactNode;
}

export function Row({ label, description, disabled, children }: RowProps) {
  return (
    <div className={`st-row${disabled ? " st-row-disabled" : ""}`}>
      <div className="st-row-text">
        <div className="st-row-label">{label}</div>
        {description && <div className="st-row-description">{description}</div>}
      </div>
      {children && <div className="st-row-control">{children}</div>}
    </div>
  );
}
