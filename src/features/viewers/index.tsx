import { useViewerStore } from "../../stores/viewer-store";
import { ImageViewer } from "./image-viewer/image-viewer";
import { OtherFile } from "./other-file/other-file";
import { PdfViewer } from "./pdf-viewer/pdf-viewer";
import { SheetViewer } from "./sheet-viewer/sheet-viewer";
import { ViewerShell } from "./viewer-shell/viewer-shell";
import { isSafeImage } from "./image-viewer/safe-image";
import type { Attachment } from "../../lib/types";
import "./viewers.css";
import "./viewers-docs.css";

function ViewerBody({ attachment }: { attachment: Attachment }) {
  if (attachment.kind === "image" && isSafeImage(attachment)) return <ImageViewer attachment={attachment} />;
  if (attachment.kind === "pdf") return <PdfViewer attachment={attachment} />;
  if (attachment.kind === "sheet") return <SheetViewer attachment={attachment} />;
  return <OtherFile attachment={attachment} />;
}

export function AttachmentViewer() {
  const attachment = useViewerStore((state) => state.attachment);
  const close = useViewerStore((state) => state.close);
  if (!attachment) return null;

  return (
    <ViewerShell attachment={attachment} onClose={close}>
      <ViewerBody key={attachment.id} attachment={attachment} />
    </ViewerShell>
  );
}
