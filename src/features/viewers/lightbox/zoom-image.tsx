import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { fileUrl } from "../../../lib/api-notes";
import type { Attachment } from "../../../lib/types";
import { ViewerStatus } from "../file-info/viewer-status";
import { useImageZoom } from "./use-image-zoom";
import { useZoomGestures } from "./use-zoom-gestures";
import { useZoomKeys } from "./use-zoom-keys";

const ICON_SIZE = 15;

export function ZoomImage({ attachment }: { attachment: Attachment }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const zoom = useImageZoom(stageRef);
  const pointer = useZoomGestures(stageRef, zoom);
  useZoomKeys(zoom.runAction);
  const { view, fitted } = zoom;
  const zoomed = view.scale > 1;
  const loaded = fitted.width > 0;

  return (
    <div className="lb-image">
      <div ref={stageRef} className={`lb-stage${zoomed ? " lb-stage-zoomed" : ""}`} onDoubleClick={zoom.toggle} {...pointer}>
        {failed && <ViewerStatus text="This image could not be shown." isError />}
        {!failed && (
          <img
            className="lb-picture"
            src={fileUrl(attachment)}
            alt={attachment.name}
            draggable={false}
            style={{
              width: loaded ? fitted.width : undefined,
              height: loaded ? fitted.height : undefined,
              visibility: loaded ? "visible" : "hidden",
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            }}
            onLoad={(event) => zoom.setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <div className="lb-zoom-bar">
        <button type="button" onClick={() => zoom.runAction("out")} title="Zoom out (−)" aria-label="Zoom out">
          <HugeiconsIcon icon={MinusSignIcon} size={ICON_SIZE} strokeWidth={1.8} />
        </button>
        <span className="lb-zoom-label">{zoom.percent}%</span>
        <button type="button" onClick={() => zoom.runAction("in")} title="Zoom in (+)" aria-label="Zoom in">
          <HugeiconsIcon icon={PlusSignIcon} size={ICON_SIZE} strokeWidth={1.8} />
        </button>
        <button type="button" className="lb-zoom-fit" onClick={() => zoom.runAction("fit")} title="Fit (0)">
          Fit
        </button>
      </div>
    </div>
  );
}
