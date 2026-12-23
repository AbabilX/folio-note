import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { ReactNode } from "react";

interface ToolButtonProps {
  icon: IconSvgElement;
  label: string;
  count?: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function ToolButton({ icon, label, count = 0, open, onToggle, children }: ToolButtonProps) {
  return (
    <div className="db-tool">
      <button
        type="button"
        className={`db-button db-tool-button${count > 0 ? " db-tool-used" : ""}`}
        aria-label={count > 0 ? `${label}, ${count} used` : label}
        title={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={onToggle}
      >
        <HugeiconsIcon icon={icon} size={15} strokeWidth={1.7} aria-hidden="true" />
        <span className="db-fold">{label}</span>
        {count > 0 && <span className="db-count">{count}</span>}
      </button>
      {open && children}
    </div>
  );
}
