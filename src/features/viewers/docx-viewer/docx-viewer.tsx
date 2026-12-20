import { useCallback, useEffect, useRef, useState } from "react";
import type { Attachment } from "../../../lib/types";
import { useFileBytes } from "../file-info/use-file-bytes";
import { ViewerStatus } from "../file-info/viewer-status";
import { useZoomKeys } from "../lightbox/use-zoom-keys";
import type { ZoomAction } from "../lightbox/zoom-keys";
import { useFitWidth } from "../pdf-viewer/use-fit-width";
import { zoomIn, zoomOut } from "../pdf-viewer/zoom";
import { DocxStage } from "./docx-stage";
import { DocxToolbar } from "./docx-toolbar";
import { renderDocxBytes, type RenderedDocx } from "./render-docx";

interface RenderState {
  rendered: RenderedDocx | null;
  error: string | null;
}

export function DocxViewer({ attachment, zoomKeys = false }: { attachment: Attachment; zoomKeys?: boolean }) {
  const file = useFileBytes(attachment);
  const [state, setState] = useState<RenderState>({ rendered: null, error: null });
  const [pageWidth, setPageWidth] = useState<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { scale, zoomTo, fitWidth } = useFitWidth(scrollerRef, pageWidth);

  useEffect(() => {
    if (!file.bytes) return;
    let cancelled = false;
    setState({ rendered: null, error: null });
    setPageWidth(null);

    renderDocxBytes(file.bytes)
      .then((rendered) => !cancelled && setState({ rendered, error: null }))
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : String(error);
        setState({ rendered: null, error: message });
      });

    return () => {
      cancelled = true;
    };
  }, [file.bytes]);

  const handleMeasureWidth = useCallback((width: number) => {
    setPageWidth((prev) => (prev === width ? prev : width));
  }, []);

  function zoomByKey(action: ZoomAction) {
    if (scale === null) return;
    if (action === "fit") fitWidth();
    else zoomTo(action === "in" ? zoomIn(scale) : zoomOut(scale));
  }

  useZoomKeys(zoomByKey, zoomKeys);

  const failure = file.error ?? state.error;
  if (failure) return <ViewerStatus text={`This Word document could not be opened. ${failure}`} isError />;
  if (!state.rendered) return <ViewerStatus text="Opening Word document…" loading />;
  if (state.rendered.isEmpty) return <ViewerStatus text="This Word document is empty." />;

  return (
    <div className="vw-docx">
      {scale !== null && (
        <DocxToolbar
          pageCount={state.rendered.pageCount}
          scale={scale}
          onZoomIn={() => zoomTo(zoomIn(scale))}
          onZoomOut={() => zoomTo(zoomOut(scale))}
          onFitWidth={fitWidth}
        />
      )}
      <div className="vw-docx-scroll" ref={scrollerRef}>
        <DocxStage rendered={state.rendered} scale={scale} onMeasureWidth={handleMeasureWidth} />
      </div>
    </div>
  );
}
