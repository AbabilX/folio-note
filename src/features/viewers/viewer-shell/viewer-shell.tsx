import { useEffect, type ReactNode } from "react";
import type { Attachment } from "../../../lib/types";
import { formatSize, iconForKind } from "../file-info/file-info";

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
        <span className="vw-header-icon">{iconForKind(attachment.kind)}</span>
        <div className="vw-header-text">
          <span className="vw-header-name">{attachment.name}</span>
          <span className="vw-header-size">{formatSize(attachment.size)}</span>
        </div>
        <button className="vw-close" onClick={onClose} aria-label="Close" title="Close (Esc)">×</button>
      </header>
      <div className="vw-body">{children}</div>
    </div>
  );
}
