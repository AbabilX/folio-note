import { useEffect, useRef } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useNearViewport } from "./use-near-viewport";

interface PdfPageProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  baseSize: { width: number; height: number };
}

export function PdfPage({ pdf, pageNumber, scale, baseSize }: PdfPageProps) {
  const holderRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const near = useNearViewport(holderRef);

  useEffect(() => {
    if (!near) return;
    let task: RenderTask | null = null;
    let cancelled = false;

    pdf.getPage(pageNumber).then((page) => {
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;
      const pixelRatio = window.devicePixelRatio || 1;
      const viewport = page.getViewport({ scale: scale * pixelRatio });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / pixelRatio)}px`;
      canvas.style.height = `${Math.floor(viewport.height / pixelRatio)}px`;
      task = page.render({ canvas, viewport });
      task.promise.catch(() => undefined);
    });

    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [near, pdf, pageNumber, scale]);

  return (
    <div
      ref={holderRef}
      className="vw-pdf-page"
      data-page={pageNumber}
      style={{ width: baseSize.width * scale, minHeight: baseSize.height * scale }}
    >
      {near && <canvas ref={canvasRef} />}
    </div>
  );
}
