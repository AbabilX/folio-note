import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { fileUrl } from "../../../lib/api-notes";
import { useViewerStore } from "../../../stores/viewer-store";
import type { AttachmentAttrs } from "./attachment-attrs";
import { KindIcon } from "../../viewers/file-info/kind-icon";
import { formatFileSize, kindLabel } from "./file-meta";
import { useAttachment } from "./use-attachment";

export function AttachmentView({ node, selected }: ReactNodeViewProps) {
  const attrs = node.attrs as AttachmentAttrs;
  const { attachment, missing } = useAttachment(attrs.id);
  const openViewer = () => attachment && useViewerStore.getState().open(attachment);
  const className = `attachment-block${selected ? " is-selected" : ""}`;

  if (attrs.kind === "image" && attachment) {
    return (
      <NodeViewWrapper className={className} data-drag-handle>
        <img className="attachment-image" src={fileUrl(attachment)} alt={attrs.name} onClick={openViewer} draggable={false} />
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper className={className} data-drag-handle>
      <button className="attachment-card" onClick={openViewer} disabled={!attachment} contentEditable={false}>
        <span className="attachment-card-icon">
          <KindIcon kind={attrs.kind} size={22} />
        </span>
        <span className="attachment-card-text">
          <span className="attachment-card-name">{attrs.name}</span>
          <span className="attachment-card-meta">
            {missing ? "File not found" : `${kindLabel(attrs.kind)} · ${formatFileSize(attrs.size)}`}
          </span>
        </span>
      </button>
    </NodeViewWrapper>
  );
}
