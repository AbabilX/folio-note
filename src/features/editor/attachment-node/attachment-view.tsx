import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useViewerStore } from "../../../stores/viewer-store";
import { saveAttachmentCopy } from "../../viewers/lightbox/save-attachment-copy";
import { resolveAttachmentKind } from "../../viewers/file-info/file-info";
import { KindIcon } from "../../viewers/file-info/kind-icon";
import { AttachmentMenu } from "../attachment-menu";
import { useMenuPoint } from "../attachment-menu/use-menu-point";
import { ImageBlock } from "../image-block";
import type { AttachmentAttrs } from "./attachment-attrs";
import { formatFileSize, kindLabel } from "./file-meta";
import { useAttachment } from "./use-attachment";

export function AttachmentView(props: ReactNodeViewProps) {
  const { node, selected, editor, getPos, deleteNode } = props;
  const attrs = node.attrs as AttachmentAttrs;
  const { attachment, missing } = useAttachment(attrs.id);
  const menu = useMenuPoint(editor, getPos);
  const openLightbox = () => attachment && useViewerStore.getState().openLightbox(attachment);

  if (attrs.kind === "image" && attachment) {
    return <ImageBlock {...props} attachment={attachment} onOpen={openLightbox} />;
  }

  const displayKind = resolveAttachmentKind(attachment?.kind ?? attrs.kind, attrs.name);

  return (
    <NodeViewWrapper className={`attachment-block${selected ? " is-selected" : ""}`} data-drag-handle>
      <button className="attachment-card" onClick={openLightbox} onContextMenu={menu.openMenu} disabled={!attachment} contentEditable={false}>
        <span className="attachment-card-icon">
          <KindIcon kind={displayKind} size={22} />
        </span>
        <span className="attachment-card-text">
          <span className="attachment-card-name">{attrs.name}</span>
          <span className="attachment-card-meta">
            {missing ? "File not found" : `${kindLabel(displayKind)} · ${formatFileSize(attrs.size)}`}
          </span>
        </span>
      </button>
      {menu.point && attachment && (
        <AttachmentMenu
          at={menu.point}
          onOpen={openLightbox}
          onSave={() => saveAttachmentCopy(attachment.id)}
          onDelete={editor.isEditable ? deleteNode : undefined}
          onClose={menu.closeMenu}
        />
      )}
    </NodeViewWrapper>
  );
}
