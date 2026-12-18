import { useEffect, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import type { Attachment } from "../../../lib/types";
import { formatSize } from "../file-info/file-info";
import { KindIcon } from "../file-info/kind-icon";

interface ViewerShellProps {
  attachment: Attachment;
  onClose: () => void;
  children: ReactNode;
}

export function ViewerShell({ attachment, onClose, children }: ViewerShellProps) {
  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="vw-overlay" role="dialog" aria-modal="true" aria-label={attachment.name}>
      <header className="vw-header" data-tauri-drag-region>
        <span className="vw-header-icon"><KindIcon kind={attachment.kind} size={18} /></span>
        <div className="vw-header-text">
          <span className="vw-header-name">{attachment.name}</span>
          <span className="vw-header-size">{formatSize(attachment.size)}</span>
        </div>
        <button className="vw-close" onClick={onClose} aria-label="Close" title="Close (Esc)">
          <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
        </button>
      </header>
      <div className="vw-body">{children}</div>
    </div>
  );
}
