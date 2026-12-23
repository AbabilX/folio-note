import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { PageStatus } from "../../../lib/types";
import { STATUS_OPTIONS } from "./status-options";

export function StatusEditor({ status, onPick }: { status: PageStatus; onPick: (status: PageStatus) => void }) {
  return (
    <>
      {STATUS_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className="pm-row"
          aria-pressed={option.value === status}
          data-autofocus={option.value === status || undefined}
          onClick={() => onPick(option.value)}
        >
          <span className={`prop-dot prop-dot-${option.value}`} />
          <span className="pm-row-label">{option.label}</span>
          {option.value === status && <HugeiconsIcon className="pm-row-mark" icon={Tick02Icon} size={14} strokeWidth={1.8} />}
        </button>
      ))}
      {status && (
        <button type="button" className="pm-row prop-remove" onClick={() => onPick("")}>
          Remove status
        </button>
      )}
    </>
  );
}
