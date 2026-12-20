import { useRef } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { fileUrl } from "../../../lib/api-notes";
import type { Attachment } from "../../../lib/types";
import { saveAttachmentCopy } from "../../viewers/lightbox/save-attachment-copy";
import { AttachmentMenu } from "../attachment-menu";
import { useMenuPoint } from "../attachment-menu/use-menu-point";
import type { AttachmentAttrs } from "../attachment-node/attachment-attrs";
import type { ImageAlign } from "../attachment-node/attachment-markdown";
import { ExpandButton } from "./expand-button";
import { ImageCaption } from "./image-caption";
import { presetWidth, type WidthPreset } from "./image-size";
import { ResizeHandles } from "./resize-handles";
import { useImageResize } from "./use-image-resize";
import "./image-block.css";

interface ImageBlockProps extends ReactNodeViewProps {
  attachment: Attachment;
  onOpen: () => void;
}

export function ImageBlock({ node, selected, editor, getPos, updateAttributes, deleteNode, attachment, onOpen }: ImageBlockProps) {
  const attrs = node.attrs as AttachmentAttrs;
  const figureRef = useRef<HTMLElement>(null);
  const align = attrs.align ?? null;
  const width = attrs.width ?? null;
  const editable = editor.isEditable;
  const startResize = useImageResize(figureRef, align, (next) => updateAttributes({ width: next }));
  const menu = useMenuPoint(editor, getPos);

  function choosePreset(preset: WidthPreset) {
    const columnWidth = figureRef.current?.parentElement?.clientWidth ?? 0;
    updateAttributes({ width: presetWidth(preset, columnWidth) });
  }

  function chooseAlign(next: ImageAlign) {
    updateAttributes({ align: next === "left" ? null : next });
  }

  function editCaption() {
    requestAnimationFrame(() => figureRef.current?.querySelector<HTMLInputElement>(".image-caption input")?.focus());
  }

  function changeCaption(caption: string | null) {
    if (editor.isEditable) updateAttributes({ caption });
  }

  function selectImage() {
    const position = getPos();
    if (editable && position !== undefined) editor.chain().focus().setNodeSelection(position).run();
    else onOpen();
  }

  const imageActions = { align, onPreset: choosePreset, onAlign: chooseAlign, onCaption: editCaption };

  return (
    <NodeViewWrapper className={`attachment-block image-block image-align-${align ?? "left"}${selected ? " is-selected" : ""}`}>
      <figure ref={figureRef} className={`image-figure${width ? " has-width" : ""}`} style={width ? { width } : undefined}>
        <div className="image-frame" data-drag-handle>
          <img
            className="attachment-image"
            src={fileUrl(attachment)}
            alt={attrs.caption || attrs.name}
            draggable={false}
            onClick={selectImage}
            onDoubleClick={onOpen}
            onContextMenu={menu.openMenu}
          />
          {editable && selected && <ResizeHandles onStart={startResize} />}
          <ExpandButton onClick={onOpen} />
        </div>
        <ImageCaption caption={attrs.caption ?? null} selected={selected} editable={editable} onChange={changeCaption} />
      </figure>
      {menu.point && (
        <AttachmentMenu
          at={menu.point}
          image={editable ? imageActions : undefined}
          onOpen={onOpen}
          onSave={() => saveAttachmentCopy(attachment.id)}
          onDelete={editable ? deleteNode : undefined}
          onClose={menu.closeMenu}
        />
      )}
    </NodeViewWrapper>
  );
}
