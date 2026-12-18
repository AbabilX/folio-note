import { useState } from "react";
import type { StepPreview } from "../model/step-preview";
import { PreviewRows } from "./preview-rows";

const FOLD_ROWS = 7;

export function StepPreviewCard({ preview }: { preview: StepPreview }) {
  const [expanded, setExpanded] = useState(false);
  const foldable = preview.rows.length > FOLD_ROWS;
  const clipped = foldable && !expanded;

  return (
    <div className={`ap-preview${clipped ? " ap-preview-clipped" : ""}`}>
      <div className="ap-preview-body">
        <PreviewRows preview={preview} />
      </div>
      {foldable && (
        <button type="button" className="ap-preview-more" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}
