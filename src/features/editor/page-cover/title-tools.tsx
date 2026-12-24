import { Image01Icon, SmileIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import "./title-tools.css";

interface TitleToolsProps {
  hasIcon: boolean;
  hasCover: boolean;
  locked: boolean;
  onAddIcon: () => void;
  onAddCover: (opener: HTMLElement) => void;
}

export function TitleTools({ hasIcon, hasCover, locked, onAddIcon, onAddCover }: TitleToolsProps) {
  if (locked || (hasIcon && hasCover)) return null;
  return (
    <div className="title-tools">
      {!hasIcon && (
        <button type="button" onClick={onAddIcon}>
          <HugeiconsIcon icon={SmileIcon} size={14} />
          Add icon
        </button>
      )}
      {!hasCover && (
        <button type="button" onClick={(event) => onAddCover(event.currentTarget)}>
          <HugeiconsIcon icon={Image01Icon} size={14} />
          Add cover
        </button>
      )}
    </div>
  );
}
