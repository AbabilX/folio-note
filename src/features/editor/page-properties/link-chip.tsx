import { Cancel01Icon, Link01Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { linkCardInfo } from "../link-card/link-card-info";
import { openExternalLink } from "../link-card/open-external-link";

interface LinkChipProps {
  url: string;
  locked: boolean;
  onEdit: (trigger: HTMLElement) => void;
  onRemove: () => void;
}

export function LinkChip({ url, locked, onEdit, onRemove }: LinkChipProps) {
  return (
    <span className="prop-chip">
      <button type="button" className="prop-chip-part" title={url} onClick={() => openExternalLink(url)}>
        <HugeiconsIcon icon={Link01Icon} size={13} strokeWidth={1.7} />
        <span className="prop-chip-text">{linkCardInfo(url, "")?.domain ?? "Link"}</span>
      </button>
      {!locked && (
        <>
          <button type="button" className="prop-chip-part" aria-label="Edit link" onClick={(event) => onEdit(event.currentTarget)}>
            <HugeiconsIcon icon={PencilEdit02Icon} size={12} strokeWidth={1.8} />
          </button>
          <button type="button" className="prop-chip-part" aria-label="Remove link" onClick={onRemove}>
            <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
          </button>
        </>
      )}
    </span>
  );
}
