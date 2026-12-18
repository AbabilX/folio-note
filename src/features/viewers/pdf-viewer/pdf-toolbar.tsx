import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon, MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";

interface PdfToolbarProps {
  page: number;
  pageCount: number;
  scale: number;
  onGoTo: (page: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
}

const ICON_SIZE = 15;

export function PdfToolbar({ page, pageCount, scale, onGoTo, onZoomIn, onZoomOut, onFitWidth }: PdfToolbarProps) {
  return (
    <div className="vw-toolbar">
      <button onClick={() => onGoTo(page - 1)} disabled={page <= 1} title="Previous page">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={ICON_SIZE} strokeWidth={1.8} />
      </button>
      <span className="vw-toolbar-label">
        {page} / {pageCount}
      </span>
      <button onClick={() => onGoTo(page + 1)} disabled={page >= pageCount} title="Next page">
        <HugeiconsIcon icon={ArrowRight01Icon} size={ICON_SIZE} strokeWidth={1.8} />
      </button>
      <span className="vw-toolbar-gap" />
      <button onClick={onZoomOut} title="Zoom out">
        <HugeiconsIcon icon={MinusSignIcon} size={ICON_SIZE} strokeWidth={1.8} />
      </button>
      <span className="vw-toolbar-label">{Math.round(scale * 100)}%</span>
      <button onClick={onZoomIn} title="Zoom in">
        <HugeiconsIcon icon={PlusSignIcon} size={ICON_SIZE} strokeWidth={1.8} />
      </button>
      <button className="vw-toolbar-text" onClick={onFitWidth} title="Fit width">Fit width</button>
    </div>
  );
}
