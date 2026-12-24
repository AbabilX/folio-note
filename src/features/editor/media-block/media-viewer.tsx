import { useState } from "react";
import type { Attachment } from "../../../lib/types";
import { OtherFile } from "../../viewers/other-file/other-file";
import { MediaPlayer } from "./media-player";
import type { MediaType } from "./media-type";

export function MediaViewer({ attachment, type }: { attachment: Attachment; type: MediaType }) {
  const [unplayable, setUnplayable] = useState(false);
  if (unplayable) return <OtherFile attachment={attachment} note="This file cannot be played here" />;

  return (
    <div className="media-stage">
      <MediaPlayer attachment={attachment} type={type} onUnplayable={() => setUnplayable(true)} />
    </div>
  );
}
