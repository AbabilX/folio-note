import type { Attachment } from "../../lib/types";
import { ImageViewer } from "./image-viewer/image-viewer";
import { isSafeImage } from "./image-viewer/safe-image";
import { OtherFile } from "./other-file/other-file";
import { PdfViewer } from "./pdf-viewer/pdf-viewer";
import { SheetViewer } from "./sheet-viewer/sheet-viewer";

export function ViewerBody({ attachment }: { attachment: Attachment }) {
  if (attachment.kind === "image" && isSafeImage(attachment)) return <ImageViewer attachment={attachment} />;
  if (attachment.kind === "pdf") return <PdfViewer attachment={attachment} />;
  if (attachment.kind === "sheet") return <SheetViewer attachment={attachment} />;
  return <OtherFile attachment={attachment} />;
}
