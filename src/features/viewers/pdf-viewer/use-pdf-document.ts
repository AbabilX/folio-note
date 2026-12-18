import { useEffect, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { loadPdf } from "./load-pdf";

interface PdfState {
  pdf: PDFDocumentProxy | null;
  pageSize: { width: number; height: number } | null;
  error: string | null;
}

export function usePdfDocument(bytes: ArrayBuffer | null): PdfState {
  const [state, setState] = useState<PdfState>({ pdf: null, pageSize: null, error: null });

  useEffect(() => {
    if (!bytes) return;
    let cancelled = false;
    const task = loadPdf(bytes);

    task.promise
      .then(async (pdf) => {
        const firstPage = await pdf.getPage(1);
        const viewport = firstPage.getViewport({ scale: 1 });
        if (!cancelled) setState({ pdf, pageSize: { width: viewport.width, height: viewport.height }, error: null });
      })
      .catch((error) => !cancelled && setState({ pdf: null, pageSize: null, error: String(error?.message ?? error) }));

    return () => {
      cancelled = true;
      task.destroy();
    };
  }, [bytes]);

  return state;
}
