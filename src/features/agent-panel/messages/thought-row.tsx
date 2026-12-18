import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

interface ThoughtRowProps {
  text: string;
  running: boolean;
}

export function ThoughtRow({ text, running }: ThoughtRowProps) {
  return (
    <details className={`ap-thought${running ? " ap-thought-busy" : ""}`}>
      <summary className="ap-thought-summary">
        <HugeiconsIcon className="ap-thought-arrow" icon={ArrowRight01Icon} size={12} strokeWidth={2} />
        <span className="ap-thought-label">Thinking…</span>
      </summary>
      <div className="ap-thought-body">{text}</div>
    </details>
  );
}
