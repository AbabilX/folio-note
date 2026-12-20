import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { SwitchRow } from "../../rows/switch-row";
import { lastBackupText } from "./backup-text";
import { useAutoBackup } from "./use-auto-backup";

export function AutoBackupGroup() {
  const { state, chooseFolder, setEnabled } = useAutoBackup();
  if (!state) return null;

  return (
    <Group title="Automatic backup" note="Off until you turn it on. Folio Note saves a backup about once a week and keeps the newest 5. It never deletes other files in that folder.">
      <Row label="Backup folder" description={state.folder || "No folder chosen."}>
        <button type="button" className="st-button" onClick={chooseFolder}>
          Choose folder…
        </button>
      </Row>
      <SwitchRow
        label="Back up automatically"
        description={state.enabled ? lastBackupText(state.last_backup) : "Choose a folder first, then turn this on."}
        checked={state.enabled}
        disabled={!state.folder}
        onChange={setEnabled}
      />
    </Group>
  );
}
