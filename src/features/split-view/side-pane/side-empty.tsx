import { HugeiconsIcon } from "@hugeicons/react";
import { LayoutRightIcon } from "@hugeicons/core-free-icons";

export function SideEmpty() {
  return (
    <div className="sv-empty">
      <span className="sv-empty-mark">
        <HugeiconsIcon icon={LayoutRightIcon} size={26} strokeWidth={1.5} />
      </span>
      <p className="sv-empty-title">Nothing beside</p>
      <p className="sv-empty-text">Drag a page or file from the sidebar here, or open a file from a note.</p>
    </div>
  );
}
