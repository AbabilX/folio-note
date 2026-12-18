import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

interface MenuRowProps {
  icon: IconSvgElement;
  label: string;
  danger?: boolean;
  onClick: () => void;
}

export function MenuRow({ icon, label, danger = false, onClick }: MenuRowProps) {
  return (
    <button type="button" role="menuitem" className={`am-row${danger ? " am-row-danger" : ""}`} onClick={onClick}>
      <HugeiconsIcon icon={icon} size={15} strokeWidth={1.8} />
      <span>{label}</span>
    </button>
  );
}
