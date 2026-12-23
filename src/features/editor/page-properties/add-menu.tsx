import { Calendar03Icon, CheckmarkCircle02Icon, Link01Icon, Tag01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { PropertyKind } from "./popup-kind";

const CHOICES = [
  { kind: "tags", label: "Tags", icon: Tag01Icon },
  { kind: "status", label: "Status", icon: CheckmarkCircle02Icon },
  { kind: "date", label: "Date", icon: Calendar03Icon },
  { kind: "link", label: "Link", icon: Link01Icon },
] as const;

export function AddMenu({ onPick }: { onPick: (kind: PropertyKind) => void }) {
  return (
    <>
      {CHOICES.map((choice) => (
        <button key={choice.kind} type="button" className="pm-row" onClick={() => onPick(choice.kind)}>
          <span className="pm-row-icon">
            <HugeiconsIcon icon={choice.icon} size={16} strokeWidth={1.6} />
          </span>
          <span className="pm-row-label">{choice.label}</span>
        </button>
      ))}
    </>
  );
}
