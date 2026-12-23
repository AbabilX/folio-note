import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

interface ChoiceRowProps {
  id: string;
  active: boolean;
  chosen: boolean;
  onPick: () => void;
  children: ReactNode;
}

export function ChoiceRow({ id, active, chosen, onPick, children }: ChoiceRowProps) {
  return (
    <button
      ref={(row) => {
        if (active) row?.scrollIntoView({ block: "nearest" });
      }}
      type="button"
      id={id}
      role="option"
      aria-selected={chosen}
      tabIndex={-1}
      className={`pm-row${active ? " pm-row-active" : ""}`}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPick}
    >
      <span className="db-choice-label">{children}</span>
      {chosen && <HugeiconsIcon className="pm-row-mark" icon={Tick02Icon} size={14} strokeWidth={2} />}
    </button>
  );
}
