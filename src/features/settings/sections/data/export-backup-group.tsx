import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { restoreAskText } from "./backup-text";
import { useDataBackup } from "./use-data-backup";
import { LiquidFill } from "../../../../components/liquid-fill";

export function ExportBackupGroup() {
  const backup = useDataBackup();
  const working = backup.busy !== null;

  return (
    <>
      <Group title="Export" note="One zip: a folder per space, your pages as Markdown files, and the pictures and files they use in an attachments folder next to them. Links between pages become relative links.">
        <Row label="Export everything" description="Save all spaces, pages and files as Markdown.">
          <button type="button" className="st-button" disabled={working} onClick={backup.exportAll}>
            {backup.busy === "export" && <LiquidFill size="xs" label="Exporting" />}
            {backup.busy === "export" ? "Exporting…" : "Export all as Markdown"}
          </button>
        </Row>
      </Group>
      <Group title="Backup" note="A backup holds your whole database and files, so you can bring everything back on this or another computer.">
        <Row label="Back up now" description="Save a zip of everything to a place you choose.">
          <button type="button" className="st-button" disabled={working} onClick={backup.backupNow}>
            {backup.busy === "backup" && <LiquidFill size="xs" label="Backing up" />}
            {backup.busy === "backup" ? "Saving…" : "Back up now"}
          </button>
        </Row>
        <Row label="Restore from backup" description={backup.restored ? "Restored. Restart Folio Note to see your notes." : "Replace your notes with a backup you saved earlier."}>
          {backup.restored ? (
            <button type="button" className="st-button" onClick={backup.restart}>
              Restart now
            </button>
          ) : (
            <button type="button" className="st-button" disabled={working} onClick={backup.pickRestore}>
              Restore from backup…
            </button>
          )}
        </Row>
        {backup.preview && (
          <Row label={`Restore ${backup.preview.path.split(/[\\/]/).pop()}?`} description={restoreAskText(backup.preview)}>
            <div className="st-button-row">
              <button type="button" className="st-button" disabled={working} onClick={backup.confirmRestore}>
                {backup.busy === "restore" && <LiquidFill size="xs" label="Restoring" />}
                {backup.busy === "restore" ? "Restoring…" : "Restore"}
              </button>
              <button type="button" className="st-button" disabled={working} onClick={backup.cancelRestore}>
                Cancel
              </button>
            </div>
          </Row>
        )}
      </Group>
    </>
  );
}
