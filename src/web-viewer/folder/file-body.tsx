import { useState } from "react";
import { formatFileSize, kindLabel } from "../../features/editor/attachment-node/file-meta";
import { MediaPlayer } from "../../features/editor/media-block/media-player";
import type { MediaType } from "../../features/editor/media-block/media-type";
import { resolveAttachmentKind } from "../../features/viewers/file-info/file-info";
import { KindIcon } from "../../features/viewers/file-info/kind-icon";
import type { Attachment } from "../../lib/types";
import { useViewerStore } from "../../stores/viewer-store";
import { fileShape } from "./item-shape";

const details = (file: Attachment) => `${kindLabel(resolveAttachmentKind(file.kind, file.name))} · ${formatFileSize(file.size)}`;

function FileCard({ file, note }: { file: Attachment; note?: string }) {
  return (
    <a className="attachment-card" href={file.path} target="_blank" rel="noopener noreferrer">
      <span className="attachment-card-icon">
        <KindIcon kind={resolveAttachmentKind(file.kind, file.name)} size={22} />
      </span>
      <span className="attachment-card-text">
        <span className="attachment-card-name" title={file.name}>{file.name}</span>
        <span className="attachment-card-meta">{note ?? details(file)}</span>
      </span>
      <span className="fv-file-open">Open file</span>
    </a>
  );
}

function Picture({ file }: { file: Attachment }) {
  return (
    <figure className="fv-file-figure">
      <button type="button" className="fv-file-picture" aria-label={`Open image ${file.name}`} onClick={() => useViewerStore.getState().openLightbox(file)}>
        <img className="attachment-image" src={file.path} alt={file.name} />
      </button>
      <figcaption className="attachment-card-meta">{details(file)}</figcaption>
    </figure>
  );
}

function Player({ file, type }: { file: Attachment; type: MediaType }) {
  const [unplayable, setUnplayable] = useState(false);
  if (unplayable) return <FileCard file={file} note="This file cannot be played here" />;
  return (
    <div className="media-block">
      <MediaPlayer attachment={file} type={type} onUnplayable={() => setUnplayable(true)} />
      <span className="attachment-card-meta">{details(file)}</span>
    </div>
  );
}

export function FileBody({ file }: { file: Attachment | null }) {
  const shape = fileShape(file);
  if (!file || shape === "lost") return <p className="fv-file-lost">This file did not come along.</p>;
  if (shape === "picture") return <Picture file={file} />;
  if (shape === "card") return <FileCard file={file} />;
  return <Player file={file} type={shape} />;
}
