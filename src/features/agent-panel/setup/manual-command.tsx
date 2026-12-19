import type { ReactNode } from "react";
import { CopyButton } from "../messages/copy-button";

interface ManualCommandProps {
  summary: string;
  command: string;
  defaultOpen?: boolean;
  children?: ReactNode;
}

export function ManualCommand({ summary, command, defaultOpen = false, children }: ManualCommandProps) {
  return (
    <details className="ap-manual-details" open={defaultOpen}>
      <summary className="ap-manual-summary">{summary}</summary>
      <div className="ap-install-cmd">
        <code>{command}</code>
        <CopyButton text={command} />
      </div>
      {children}
    </details>
  );
}
