import { useMemo, useState } from "react";
import { CenterDialog, DialogEmpty, DialogList, DialogRow } from "../../../components/center-dialog";
import { useTreeStore } from "../../../stores/tree-store";
import { exactTime } from "../model/relative-time";
import { ChangesBar } from "./changes/changes-bar";
import { useCurrentContent } from "./changes/use-current-content";
import { versionChanges } from "./changes/version-changes";
import { useHistoryStore } from "./history-store";
import { restoreVersion } from "./restore-version";
import { useVersions } from "./use-versions";
import { VersionPreview } from "./version-preview";
import "./history.css";
import "./changes/changes.css";

function HistoryBody({ pageId }: { pageId: number }) {
  const close = useHistoryStore((state) => state.close);
  const locked = useTreeStore((state) => state.nodes.find((node) => node.id === pageId)?.locked ?? false);
  const { versions, selectedId, setSelectedId, body } = useVersions(pageId);
  const current = useCurrentContent(pageId);
  const [showChanges, setShowChanges] = useState(true);
  const shown = body && body.id === selectedId ? body : null;
  const changes = useMemo(() => (showChanges && shown && current !== null ? versionChanges(shown.content, current) : null), [showChanges, shown, current]);

  async function restore() {
    if (selectedId !== null && (await restoreVersion(pageId, selectedId))) close();
  }

  const footer = (
    <>
      <span className="cd-footer-note">{locked ? "Unlock the page to restore a version." : "Pick a version, then restore it."}</span>
      <button className="cd-button" disabled={selectedId === null || locked} onClick={restore}>
        Restore this version
      </button>
    </>
  );

  return (
    <CenterDialog open onClose={close} title="Version history" badge={versions?.length || undefined} width={960} footer={footer}>
      <ChangesBar shown={showChanges} summary={changes?.summary ?? ""} onToggle={setShowChanges} />
      <div className="pm-history">
        <div className="pm-history-preview">
          {shown ? <VersionPreview content={changes?.content ?? shown.content} marks={changes?.marks} /> : <p className="pm-history-note">Pick a version</p>}
        </div>
        <aside className="pm-history-side">
          {versions?.length === 0 ? (
            <DialogEmpty title="No versions yet" hint="Folio Note keeps one every 10 minutes while you write, and one around every agent edit." />
          ) : (
            <DialogList>
              {versions?.map((version) => (
                <DialogRow
                  key={version.id}
                  title={exactTime(version.created_at)}
                  trailing={<span className="pm-history-source">{version.source === "agent" ? "Agent" : "You"}</span>}
                  selected={version.id === selectedId}
                  onSelect={() => setSelectedId(version.id)}
                />
              ))}
            </DialogList>
          )}
        </aside>
      </div>
    </CenterDialog>
  );
}

export function HistoryModal() {
  const pageId = useHistoryStore((state) => state.pageId);
  if (pageId === null) return null;
  return <HistoryBody key={pageId} pageId={pageId} />;
}
