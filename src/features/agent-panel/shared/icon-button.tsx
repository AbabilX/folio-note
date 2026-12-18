import { HugeiconsIcon } from "@hugeicons/react";
import type { SparklesIcon } from "@hugeicons/core-free-icons";

interface IconButtonProps {
  icon: typeof SparklesIcon;
  title: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}

export function IconButton({ icon, title, onClick, active, disabled }: IconButtonProps) {
  return (
    <button
      className={`ap-icon-button${active ? " ap-icon-button-on" : ""}`}
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
    >
      <HugeiconsIcon icon={icon} size={16} strokeWidth={1.7} />
    </button>
  );
}
