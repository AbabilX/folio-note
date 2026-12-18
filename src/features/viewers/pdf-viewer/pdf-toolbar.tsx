interface PdfToolbarProps {
  page: number;
  pageCount: number;
  scale: number;
  onGoTo: (page: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
}

export function PdfToolbar({ page, pageCount, scale, onGoTo, onZoomIn, onZoomOut, onFitWidth }: PdfToolbarProps) {
  return (
    <div className="vw-toolbar">
      <button onClick={() => onGoTo(page - 1)} disabled={page <= 1} title="Previous page">‹</button>
      <span className="vw-toolbar-label">
        {page} / {pageCount}
      </span>
      <button onClick={() => onGoTo(page + 1)} disabled={page >= pageCount} title="Next page">›</button>
      <span className="vw-toolbar-gap" />
      <button onClick={onZoomOut} title="Zoom out">−</button>
      <span className="vw-toolbar-label">{Math.round(scale * 100)}%</span>
      <button onClick={onZoomIn} title="Zoom in">+</button>
      <button className="vw-toolbar-text" onClick={onFitWidth} title="Fit width">Fit width</button>
    </div>
  );
}
