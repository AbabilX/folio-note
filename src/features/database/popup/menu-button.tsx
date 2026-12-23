import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { ReactNode } from "react";

interface MenuButtonProps {
  icon: IconSvgElement;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  after?: ReactNode;
  onPick: () => void;
}

export function MenuButton({ icon, label, danger, disabled, after, onPick }: MenuButtonProps) {
  return (
    <button type="button" className={`pm-row${danger ? " pm-row-danger" : ""}`} disabled={disabled} onClick={onPick}>
      <span className="pm-row-icon">
        <HugeiconsIcon icon={icon} size={16} strokeWidth={1.6} />
      </span>
      <span className="pm-row-label">{label}</span>
      {after}
    </button>
  );
}
