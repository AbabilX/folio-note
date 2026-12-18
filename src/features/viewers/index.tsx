import { useViewerStore } from "../../stores/viewer-store";
import { ViewerBody } from "./viewer-body";
import { ViewerShell } from "./viewer-shell/viewer-shell";
import "./viewers.css";
import "./viewers-docs.css";

export { ViewerBody } from "./viewer-body";
export { KindIcon } from "./file-info/kind-icon";
export { AttachmentLightbox } from "./lightbox";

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
