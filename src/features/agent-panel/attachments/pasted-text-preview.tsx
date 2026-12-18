import { useRef } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { useDismiss } from "../shared/use-dismiss";

interface PreviewProps {
  text: string;
  lines: number;
  onClose: () => void;
}

export function PastedTextPreview({ text, lines, onClose }: PreviewProps) {
  const box = useRef<HTMLDivElement>(null);
  useDismiss(box, true, onClose);
  return (
    <div ref={box} className="ap-popover ap-paste-preview" role="dialog" aria-label="Pasted text">
      <div className="ap-paste-preview-head">
        <span>Pasted text · {lines} lines</span>
        <button type="button" className="ap-icon-button" title="Close" aria-label="Close" onClick={onClose}>
          <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} />
        </button>
      </div>
      <pre>{text}</pre>
    </div>
  );
}
