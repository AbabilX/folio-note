import type { JSONContent } from "@tiptap/react";
import { blockText, blocksOf, type BlockHunk } from "./review-diff";
import type { HunkStatus } from "./review-rebase";

interface HunkViewProps {
  hunk: BlockHunk;
  before: JSONContent;
  after: JSONContent;
  status: HunkStatus;
  busy: boolean;
  onRevert: () => void;
}

function linesOf(blocks: JSONContent[]): string[] {
  return blocks.flatMap((block) => blockText(block).split("\n"));
}

const STATUS_LABEL = { reverted: "Reverted", conflict: "Changed by you" } as const;

export function HunkView({ hunk, before, after, status, busy, onRevert }: HunkViewProps) {
  const removed = linesOf(blocksOf(before).slice(hunk.oldFrom, hunk.oldTo));
  const added = linesOf(blocksOf(after).slice(hunk.newFrom, hunk.newTo));

  return (
    <div className={`ap-review-hunk${status.state === "reverted" ? " ap-review-hunk-done" : ""}`}>
      <div className="ap-diff-body ap-review-hunk-body">
        {removed.map((text, index) => (
          <div key={`r${index}`} className="ap-review-line ap-review-line-del">
            <span className="ap-review-sign">-</span>
            <span className="ap-diff-code">{text || " "}</span>
          </div>
        ))}
        {added.map((text, index) => (
          <div key={`a${index}`} className="ap-review-line ap-diff-line-add">
            <span className="ap-review-sign ap-review-sign-add">+</span>
            <span className="ap-diff-code">{text || " "}</span>
          </div>
        ))}
      </div>
      <div className="ap-review-hunk-foot">
        {status.state === "pending" ? (
          <button type="button" className="ap-changes-btn" disabled={busy} onClick={onRevert}>
            Revert
          </button>
        ) : (
          <span className="ap-changes-tag">{STATUS_LABEL[status.state]}</span>
        )}
      </div>
    </div>
  );
}
