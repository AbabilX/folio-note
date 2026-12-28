import type { SharePreview } from "../model/share-api";
import { blockers, filesText } from "../model/share-text";

/** The size of what goes out, and every file that is too large for it. */
export function WhatIsSent({ preview }: { preview: SharePreview | null }) {
  if (!preview) return null;
  const problems = blockers(preview);

  return (
    <>
      <div className="share-line">
        <span className="share-line-label">What is sent</span>
        <span>{`This page. ${filesText(preview.files, preview.bytes)}`}</span>
      </div>
      {problems.length > 0 && (
        <ul className="share-problem share-list" role="alert">
          {problems.map((problem, index) => (
            <li key={index}>{problem}</li>
          ))}
        </ul>
      )}
    </>
  );
}
