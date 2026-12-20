import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowExpand01Icon } from "@hugeicons/core-free-icons";

export function ExpandButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      className="image-expand"
      aria-label="Open image"
      title="Open image"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <HugeiconsIcon icon={ArrowExpand01Icon} size={14} strokeWidth={1.8} />
    </button>
  );
}
