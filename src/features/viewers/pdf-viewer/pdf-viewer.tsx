import { useRef, useState } from "react";
import type { Attachment } from "../../../lib/types";
import { useFileBytes } from "../file-info/use-file-bytes";
import { ViewerStatus } from "../file-info/viewer-status";
import { PdfPage } from "./pdf-page";
import { PdfToolbar } from "./pdf-toolbar";
import { usePdfDocument } from "./use-pdf-document";
import { useFitWidth } from "./use-fit-width";
import { zoomIn, zoomOut } from "./zoom";
import { useZoomKeys } from "../lightbox/use-zoom-keys";
import type { ZoomAction } from "../lightbox/zoom-keys";

export function PdfViewer({ attachment, zoomKeys = false }: { attachment: Attachment; zoomKeys?: boolean }) {
  const file = useFileBytes(attachment);
  const { pdf, pageSize, error } = usePdfDocument(file.bytes);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { scale, zoomTo, fitWidth } = useFitWidth(scrollerRef, pageSize?.width ?? null);
  const [page, setPage] = useState(1);
  useZoomKeys(zoomByKey, zoomKeys);

  function zoomByKey(action: ZoomAction) {
    if (scale === null) return;
    if (action === "fit") fitWidth();
    else zoomTo(action === "in" ? zoomIn(scale) : zoomOut(scale));
  }

  function goTo(pageNumber: number) {
    const target = scrollerRef.current?.querySelector(`[data-page="${pageNumber}"]`);
    target?.scrollIntoView({ block: "start" });
  }

  function trackPage() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const middle = scroller.scrollTop + scroller.clientHeight / 3;
    const pages = scroller.querySelectorAll<HTMLElement>("[data-page]");
    for (const element of pages) {
      if (element.offsetTop + element.offsetHeight > middle) {
        setPage(Number(element.dataset.page));
        return;
      }
    }
  }

  const failure = file.error ?? error;
  if (failure) return <ViewerStatus text={`This PDF could not be opened. ${failure}`} isError />;

  const ready = pdf && pageSize && scale !== null;
  const pageNumbers = pdf ? Array.from({ length: pdf.numPages }, (_, index) => index + 1) : [];

  return (
    <div className="vw-pdf">
      {ready && (
        <PdfToolbar
          page={page}
          pageCount={pdf.numPages}
          scale={scale}
          onGoTo={goTo}
          onZoomIn={() => zoomTo(zoomIn(scale))}
          onZoomOut={() => zoomTo(zoomOut(scale))}
          onFitWidth={fitWidth}
        />
      )}
      <div className="vw-pdf-scroll" ref={scrollerRef} onScroll={trackPage}>
        {!ready && <ViewerStatus text="Opening PDF…" />}
        {ready &&
          pageNumbers.map((number) => (
            <PdfPage key={number} pdf={pdf} pageNumber={number} scale={scale} baseSize={pageSize} />
          ))}
      </div>
    </div>
  );
}
