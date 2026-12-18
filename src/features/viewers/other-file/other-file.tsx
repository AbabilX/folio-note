import type { Attachment } from "../../../lib/types";
import { extensionOf, formatSize, iconForKind } from "../file-info/file-info";

export function OtherFile({ attachment }: { attachment: Attachment }) {
  const extension = extensionOf(attachment.name).toUpperCase() || "FILE";

  return (
    <div className="vw-other">
      <div className="vw-other-card">
        <span className="vw-other-icon">{iconForKind("other")}</span>
        <p className="vw-other-name">{attachment.name}</p>
        <p className="vw-other-meta">
          {extension} · {formatSize(attachment.size)} · {attachment.mime || "unknown type"}
        </p>
        <p className="vw-other-note">Cairn can't preview this kind of file yet.</p>
      </div>
    </div>
  );
}
