import { useState } from "react";
import { fileUrl } from "../../../lib/api-notes";
import type { Attachment } from "../../../lib/types";
import { ViewerStatus } from "../file-info/viewer-status";

export function ImageViewer({ attachment }: { attachment: Attachment }) {
  const [zoomed, setZoomed] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) return <ViewerStatus text="This image could not be shown." isError />;

  return (
    <div className={`vw-image${zoomed ? " vw-image-zoomed" : ""}`} onClick={() => setZoomed(!zoomed)}>
      <img
        src={fileUrl(attachment)}
        alt={attachment.name}
        draggable={false}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
