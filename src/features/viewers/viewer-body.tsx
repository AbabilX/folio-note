import type { Attachment } from "../../lib/types";
import { mediaTypeOf } from "../editor/media-block/media-type";
import { MediaViewer } from "../editor/media-block/media-viewer";
import { DocxViewer } from "./docx-viewer/docx-viewer";
import { resolveAttachmentKind } from "./file-info/file-info";
import { ImageViewer } from "./image-viewer/image-viewer";
import { isSafeImage } from "./image-viewer/safe-image";
import { OtherFile } from "./other-file/other-file";
import { PdfViewer } from "./pdf-viewer/pdf-viewer";
import { SheetViewer } from "./sheet-viewer/sheet-viewer";

export function ViewerBody({ attachment }: { attachment: Attachment }) {
  const kind = resolveAttachmentKind(attachment.kind, attachment.name);
  const mediaType = mediaTypeOf(attachment.name);
  if (mediaType) return <MediaViewer key={attachment.id} attachment={attachment} type={mediaType} />;
  if (kind === "image" && isSafeImage(attachment)) return <ImageViewer attachment={attachment} />;
  if (kind === "pdf") return <PdfViewer attachment={attachment} />;
  if (kind === "sheet") return <SheetViewer attachment={attachment} />;
  if (kind === "doc") return <DocxViewer key={attachment.id} attachment={attachment} />;
  return <OtherFile attachment={attachment} />;
}
