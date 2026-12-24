import { useEffect, useRef, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { wrapTab } from "../../../components/center-dialog/model/wrap-tab";
import { useRestoreFocus } from "../../../components/center-dialog/use-dialog-keys";
import type { Attachment } from "../../../lib/types";
import { useViewerStore } from "../../../stores/viewer-store";
import { DocxViewer } from "../docx-viewer/docx-viewer";
import { resolveAttachmentKind } from "../file-info/file-info";
import { isSafeImage } from "../image-viewer/safe-image";
import { PdfViewer } from "../pdf-viewer/pdf-viewer";
import { ViewerBody } from "../viewer-body";
import { useEscapeToClose } from "./escape-to-close";
import { LightboxHeader } from "./lightbox-header";
import { ZoomImage } from "./zoom-image";
import "./lightbox.css";

const FOCUSABLE = "button:not(:disabled), input, select, audio, video, [tabindex='0']";

function LightboxBody({ attachment }: { attachment: Attachment }) {
  const kind = resolveAttachmentKind(attachment.kind, attachment.name);
  if (kind === "image" && isSafeImage(attachment)) return <ZoomImage attachment={attachment} />;
  if (kind === "pdf") return <PdfViewer attachment={attachment} zoomKeys />;
  if (kind === "doc") return <DocxViewer key={attachment.id} attachment={attachment} zoomKeys />;
  return <ViewerBody attachment={attachment} />;
}

function keepFocusInside(event: KeyboardEvent, panel: HTMLElement) {
  const controls = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
  const target = wrapTab(controls.indexOf(document.activeElement as HTMLElement), controls.length, event.shiftKey);
  if (target === null) return;
  event.preventDefault();
  controls[target].focus();
}

function Lightbox({ attachment, onClose }: { attachment: Attachment; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useRestoreFocus();
  useEscapeToClose(onClose);
  useEffect(() => panelRef.current?.focus(), []);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Tab" && panelRef.current) keepFocusInside(event, panelRef.current);
  }

  return (
    <div className="lb-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div ref={panelRef} className="lb-panel" role="dialog" aria-modal="true" aria-label={attachment.name} tabIndex={-1} onKeyDown={handleKeyDown}>
        <LightboxHeader attachment={attachment} onClose={onClose} />
        <div className="lb-body">
          <LightboxBody attachment={attachment} />
        </div>
      </div>
    </div>
  );
}

export function AttachmentLightbox() {
  const attachment = useViewerStore((state) => state.lightbox);
  const close = useViewerStore((state) => state.closeLightbox);
  if (!attachment) return null;
  return createPortal(<Lightbox key={attachment.id} attachment={attachment} onClose={close} />, document.body);
}
