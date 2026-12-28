import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, type MouseEvent } from "react";
import { formatSize } from "../../features/viewers/file-info/file-info";
import { ZoomImage } from "../../features/viewers/lightbox/zoom-image";
import type { Attachment } from "../../lib/types";
import { useViewerStore } from "../../stores/viewer-store";
import { openInNewTab } from "../links/open-in-new-tab";
import "../../features/viewers/viewers.css";
import "../../features/viewers/lightbox/lightbox.css";

/** Folio's blocks ask for the app's lightbox. Here a picture gets it, any other file its own tab. */
function sendFilesToNewTab() {
  return useViewerStore.subscribe(({ lightbox, closeLightbox }) => {
    if (!lightbox || lightbox.kind === "image") return;
    closeLightbox();
    openInNewTab(lightbox.path);
  });
}

function PictureDialog({ picture, onClose }: { picture: Attachment; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => dialogRef.current?.showModal(), []);
  const closeFromOutside = (event: MouseEvent) => event.target === event.currentTarget && onClose();

  return (
    <dialog ref={dialogRef} className="lb-overlay fv-dialog" aria-label={picture.name} onClose={onClose} onMouseDown={closeFromOutside}>
      <div className="lb-panel">
        <header className="lb-header">
          <div className="lb-header-text">
            <span className="lb-header-name">{picture.name}</span>
            <span className="lb-header-size">{formatSize(picture.size)}</span>
          </div>
          <a className="lb-header-button" href={picture.path} target="_blank" rel="noopener noreferrer">Open in new tab</a>
          <button type="button" className="lb-close" onClick={onClose} aria-label="Close" title="Close (Esc)">
            <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
          </button>
        </header>
        <div className="lb-body">
          <ZoomImage attachment={picture} />
        </div>
      </div>
    </dialog>
  );
}

export function OpenedFile() {
  const picture = useViewerStore((state) => state.lightbox);
  const close = useViewerStore((state) => state.closeLightbox);
  useEffect(sendFilesToNewTab, []);
  return picture?.kind === "image" ? <PictureDialog picture={picture} onClose={close} /> : null;
}
