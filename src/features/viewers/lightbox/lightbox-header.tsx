import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Download04Icon } from "@hugeicons/core-free-icons";
import type { Attachment } from "../../../lib/types";
import { formatSize } from "../file-info/file-info";
import { KindIcon } from "../file-info/kind-icon";
import { saveAttachmentCopy } from "./save-attachment-copy";

interface LightboxHeaderProps {
  attachment: Attachment;
  onClose: () => void;
}

const ICON_SIZE = 16;

export function LightboxHeader({ attachment, onClose }: LightboxHeaderProps) {
  return (
    <header className="lb-header">
      <span className="lb-header-icon"><KindIcon kind={attachment.kind} size={18} /></span>
      <div className="lb-header-text">
        <span className="lb-header-name" title={attachment.name}>{attachment.name}</span>
        <span className="lb-header-size">{formatSize(attachment.size)}</span>
      </div>
      <button type="button" className="lb-header-button" onClick={() => saveAttachmentCopy(attachment.id)}>
        <HugeiconsIcon icon={Download04Icon} size={ICON_SIZE} strokeWidth={1.8} />
        <span>Save to computer</span>
      </button>
      <button type="button" className="lb-close" onClick={onClose} aria-label="Close" title="Close (Esc)">
        <HugeiconsIcon icon={Cancel01Icon} size={ICON_SIZE} strokeWidth={1.8} />
      </button>
    </header>
  );
}
