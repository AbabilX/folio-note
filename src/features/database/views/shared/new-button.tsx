import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

export function NewButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="db-button db-add-row" onClick={onClick}>
      <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={1.7} />
      New
    </button>
  );
}
