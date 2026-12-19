import { HugeiconsIcon } from "@hugeicons/react";
import { MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";

interface DocxToolbarProps {
  pageCount: number;
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
}

const ICON_SIZE = 15;

export function DocxToolbar({ pageCount, scale, onZoomIn, onZoomOut, onFitWidth }: DocxToolbarProps) {
  const pageText = pageCount === 1 ? "1 page" : `${pageCount} pages`;

  return (
    <div className="vw-toolbar">
      {pageCount > 0 && <span className="vw-toolbar-label vw-docx-pages">{pageText}</span>}
      <span className="vw-toolbar-gap" />
      <button type="button" onClick={onZoomOut} aria-label="Zoom out" title="Zoom out">
        <HugeiconsIcon icon={MinusSignIcon} size={ICON_SIZE} strokeWidth={1.8} />
      </button>
      <span className="vw-toolbar-label">{Math.round(scale * 100)}%</span>
      <button type="button" onClick={onZoomIn} aria-label="Zoom in" title="Zoom in">
        <HugeiconsIcon icon={PlusSignIcon} size={ICON_SIZE} strokeWidth={1.8} />
      </button>
      <button type="button" className="vw-toolbar-text" onClick={onFitWidth} title="Fit width">
        Fit width
      </button>
    </div>
  );
}
