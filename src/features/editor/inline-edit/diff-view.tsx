import { useMemo } from "react";
import { previewText } from "./editor/format-safety";
import { diffStats, diffWords } from "./model/word-diff";

export function DiffView({ before, after }: { before: string; after: string }) {
  const parts = useMemo(() => diffWords(previewText(before), previewText(after)), [before, after]);
  const stats = diffStats(parts);
  return (
    <div className="inline-edit-diff">
      <div className="inline-edit-diff-stats">
        <span className="inline-edit-stat-added">+{stats.added}</span>
        <span className="inline-edit-stat-removed">−{stats.removed}</span>
        <span>words</span>
      </div>
      <div className="inline-edit-diff-body">
        {parts.map((part, index) => {
          if (part.kind === "removed") return <del key={index}>{part.text}</del>;
          if (part.kind === "added") return <ins key={index}>{part.text}</ins>;
          return <span key={index}>{part.text}</span>;
        })}
      </div>
    </div>
  );
}
