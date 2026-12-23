import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

export function CheckMark({ checked, label }: { checked: boolean; label: string }) {
  return (
    <span className={`db-check${checked ? " db-check-on" : ""}`} role="checkbox" aria-checked={checked} aria-label={label}>
      {checked && <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2.6} aria-hidden="true" />}
    </span>
  );
}
