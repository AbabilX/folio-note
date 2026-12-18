import "./dialog-rows.css";
import type { KeyboardEvent, ReactNode } from "react";

interface DialogRowProps {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  selected?: boolean;
  onSelect?: () => void;
}

export function DialogList({ children }: { children: ReactNode }) {
  return <div className="cd-list" role="listbox">{children}</div>;
}

export function DialogRow({ icon, title, subtitle, trailing, selected = false, onSelect }: DialogRowProps) {
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && event.target === event.currentTarget) onSelect?.();
  }

  return (
    <div
      className={`cd-row${onSelect ? " cd-row-clickable" : ""}${selected ? " cd-row-selected" : ""}`}
      role="option"
      aria-selected={selected}
      data-dialog-row
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
    >
      {icon && <span className="cd-row-icon">{icon}</span>}
      <span className="cd-row-text">
        <span className="cd-row-title">{title}</span>
        {subtitle && <span className="cd-row-subtitle">{subtitle}</span>}
      </span>
      {trailing && <span className="cd-row-trailing" onClick={(event) => event.stopPropagation()}>{trailing}</span>}
    </div>
  );
}

export function DialogEmpty({ icon, title, hint }: { icon?: ReactNode; title: string; hint?: string }) {
  return (
    <div className="cd-empty">
      {icon}
      <strong>{title}</strong>
      {hint && <span>{hint}</span>}
    </div>
  );
}
