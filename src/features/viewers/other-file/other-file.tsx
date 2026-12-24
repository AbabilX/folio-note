import type { Attachment } from "../../../lib/types";
import { extensionOf, formatSize } from "../file-info/file-info";
import { KindIcon } from "../file-info/kind-icon";

interface OtherFileProps {
  attachment: Attachment;
  note?: string;
}

export function OtherFile({ attachment, note = "Folio Note can't preview this kind of file yet." }: OtherFileProps) {
  const extension = extensionOf(attachment.name).toUpperCase() || "FILE";

  return (
    <div className="vw-other">
      <div className="vw-other-card">
        <span className="vw-other-icon"><KindIcon kind="other" size={40} /></span>
        <p className="vw-other-name">{attachment.name}</p>
        <p className="vw-other-meta">
          {extension} · {formatSize(attachment.size)} · {attachment.mime || "unknown type"}
        </p>
        <p className="vw-other-note">{note}</p>
      </div>
    </div>
  );
}
