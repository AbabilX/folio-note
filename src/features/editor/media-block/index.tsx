import type { MouseEvent } from "react";
import type { Attachment } from "../../../lib/types";
import { formatFileSize } from "../attachment-node/file-meta";
import { MediaPlayer } from "./media-player";
import type { MediaType } from "./media-type";

interface MediaBlockProps {
  attachment: Attachment;
  type: MediaType;
  name: string;
  size: number;
  onUnplayable: () => void;
  onContextMenu: (event: MouseEvent) => void;
}

export function MediaBlock({ attachment, type, name, size, onUnplayable, onContextMenu }: MediaBlockProps) {
  return (
    <div className="media-block" contentEditable={false} onContextMenu={onContextMenu}>
      <MediaPlayer attachment={attachment} type={type} onUnplayable={onUnplayable} />
      <div className="media-caption" data-drag-handle>
        <span className="media-name" title={name}>
          {name}
        </span>
        <span className="media-size">{formatFileSize(size)}</span>
      </div>
    </div>
  );
}
