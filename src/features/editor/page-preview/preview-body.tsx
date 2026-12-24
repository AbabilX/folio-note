import { tagColor } from "../../../lib/tag-color";
import { statusLabel } from "../page-properties/status-options";
import type { PreviewData } from "./read-preview";

export function PreviewBody({ data }: { data: PreviewData }) {
  return (
    <>
      {(data.status || data.tags.length > 0) && (
        <div className="pv-chips">
          {data.status && <span className="pv-chip pv-status">{statusLabel(data.status)}</span>}
          {data.tags.map((tag) => (
            <span key={tag} className="pv-chip">
              <span className="pv-dot" style={{ background: tagColor(tag) }} />
              {tag}
            </span>
          ))}
        </div>
      )}
      <p className={`pv-text${data.excerpt ? "" : " pv-empty"}`}>{data.excerpt || "No text yet"}</p>
    </>
  );
}
