import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { useTreeStore } from "../../../stores/tree-store";
import { exactTime } from "../model/relative-time";
import { useHistoryStore } from "./history-store";
import { restoreVersion } from "./restore-version";
import { useVersions } from "./use-versions";
import { VersionPreview } from "./version-preview";
import "./history.css";

function HistoryBody({ pageId }: { pageId: number }) {
  const close = useHistoryStore((state) => state.close);
  const locked = useTreeStore((state) => state.nodes.find((node) => node.id === pageId)?.locked ?? false);
  const { versions, selectedId, setSelectedId, body } = useVersions(pageId);

  async function restore() {
    if (selectedId !== null && (await restoreVersion(pageId, selectedId))) close();
  }

  return (
    <div className="pm-history-backdrop" onMouseDown={close} onKeyDown={(event) => event.key === "Escape" && close()}>
      <div className="pm-history" role="dialog" aria-label="Version history" onMouseDown={(event) => event.stopPropagation()}>
        <div className="pm-history-preview">
          {body && body.id === selectedId ? <VersionPreview content={body.content} /> : <p className="pm-history-note">Pick a version</p>}
        </div>
        <aside className="pm-history-side">
          <header className="pm-history-head">
            <span>Version history</span>
            <button className="pm-trash-action" title="Close" autoFocus onClick={close}>
              <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={1.8} />
            </button>
          </header>
          <div className="pm-history-list">
            {versions?.length === 0 && <p className="pm-history-note">No versions yet. Cairn keeps one every 10 minutes while you write, and one around every agent edit.</p>}
            {versions?.map((version) => (
              <button
                key={version.id}
                className={`pm-history-row${version.id === selectedId ? " pm-history-row-active" : ""}`}
                onClick={() => setSelectedId(version.id)}
              >
                <span>{exactTime(version.created_at)}</span>
                <span className="pm-history-source">{version.source === "agent" ? "Agent" : "You"}</span>
              </button>
            ))}
          </div>
          <button className="pm-button pm-history-restore" disabled={selectedId === null || locked} onClick={restore}>
            {locked ? "Unlock the page to restore" : "Restore this version"}
          </button>
        </aside>
      </div>
    </div>
  );
}

export function HistoryModal() {
  const pageId = useHistoryStore((state) => state.pageId);
  if (pageId === null) return null;
  return <HistoryBody key={pageId} pageId={pageId} />;
}
