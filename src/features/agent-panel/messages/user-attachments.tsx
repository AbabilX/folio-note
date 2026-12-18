import { HugeiconsIcon } from "@hugeicons/react";
import { Pdf01Icon, TextIcon } from "@hugeicons/core-free-icons";
import { formatSize, type AttachmentSummary } from "../model/attachments";

function FilePill({ item }: { item: AttachmentSummary }) {
  const isText = item.kind === "text";
  const label = isText ? `Pasted text · ${item.lines ?? 0} lines` : `${item.name} · ${formatSize(item.size)}`;
  return (
    <span className="ap-user-file" title={isText ? item.preview : item.name}>
      <HugeiconsIcon icon={isText ? TextIcon : Pdf01Icon} size={12} strokeWidth={1.8} />
      <span>{label}</span>
    </span>
  );
}

export function UserAttachments({ items }: { items: AttachmentSummary[] }) {
  return (
    <div className="ap-user-files">
      {items.map((item, index) =>
        item.kind === "image" && item.thumbnail ? (
          <img key={index} className="ap-user-image" src={item.thumbnail} alt={item.name} title={`${item.name} · ${formatSize(item.size)}`} />
        ) : (
          <FilePill key={index} item={item} />
        ),
      )}
    </div>
  );
}
