import { HugeiconsIcon } from "@hugeicons/react";
import { DashboardSquare01Icon, File01Icon, Folder01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { openMentionedPage } from "../../editor/page-mention/open-mentioned-page";
import { highlightParts, type LineRow, type MatchRow, type OutlineRow, type StepPreview, type TreeRow } from "../model/step-preview";

const TREE_ICONS: Record<string, typeof File01Icon> = { folder: Folder01Icon, page: Note01Icon, space: DashboardSquare01Icon };

function LineRows({ rows }: { rows: LineRow[] }) {
  return rows.map((row, index) => (
    <div key={index} className="ap-preview-line ap-preview-mono">
      {row.number !== undefined && <span className="ap-preview-num">{row.number}</span>}
      <span className="ap-preview-text">{row.text}</span>
    </div>
  ));
}

function OutlineRows({ rows }: { rows: OutlineRow[] }) {
  return rows.map((row, index) => (
    <div key={index} className="ap-preview-line" style={{ paddingLeft: (row.level - 1) * 14 }}>
      <span className={`ap-preview-text${row.level === 1 ? " ap-preview-strong" : ""}`}>{row.text}</span>
      <span className="ap-preview-aside">{row.lines}</span>
    </div>
  ));
}

function MatchRows({ rows, query }: { rows: MatchRow[]; query: string }) {
  return rows.map((row, index) => (
    <div key={index} className="ap-preview-match">
      <div className="ap-preview-line">
        <button type="button" className="ap-preview-title" onClick={(event) => row.pageId !== undefined && openMentionedPage(row.pageId, event.metaKey || event.ctrlKey)}>
          {row.title}
        </button>
        {row.line !== undefined && <span className="ap-preview-aside">line {row.line}</span>}
      </div>
      {row.text && (
        <div className="ap-preview-line ap-preview-mono">
          <span className="ap-preview-text">
            {highlightParts(row.text, query).map((part, at) => (part.hit ? <mark key={at}>{part.text}</mark> : <span key={at}>{part.text}</span>))}
          </span>
        </div>
      )}
    </div>
  ));
}

function TreeRows({ rows }: { rows: TreeRow[] }) {
  return rows.map((row, index) => (
    <div key={index} className="ap-preview-line" style={{ paddingLeft: row.depth * 14 }}>
      <HugeiconsIcon className="ap-preview-icon" icon={TREE_ICONS[row.nodeKind] ?? File01Icon} size={12} strokeWidth={1.7} />
      <span className="ap-preview-text">{row.text}</span>
    </div>
  ));
}

export function PreviewRows({ preview }: { preview: StepPreview }) {
  if (preview.kind === "lines") return <LineRows rows={preview.rows} />;
  if (preview.kind === "outline") return <OutlineRows rows={preview.rows} />;
  if (preview.kind === "matches") return <MatchRows rows={preview.rows} query={preview.query} />;
  return <TreeRows rows={preview.rows} />;
}
