import { CopyBlock } from "../settings/rows/copy-block";
import { updatesApi } from "./api";
import { installCommandFor } from "./model/update-text";
import { useUpdateStore } from "./update-store";
import "./update-panel.css";
import { LiquidFill } from "../../components/liquid-fill";

function StatusLine() {
  const { status, currentVersion, update, progress, fraction } = useUpdateStore();
  if (status === "checking") return <p className="up-status"><LiquidFill size="xs" label="Checking for updates" />Checking for updates…</p>;
  if (status === "up-to-date") return <p className="up-status">Folio Note {currentVersion} is up to date.</p>;
  if (status === "downloading") {
    return (
      <p className="up-status">
        <LiquidFill size="xs" label="Downloading update" value={fraction} />
        Downloading Folio Note {update?.version}… {progress}
      </p>
    );
  }
  if (status === "ready") return <p className="up-status">Folio Note {update?.version} is ready. Restart to use it.</p>;
  if (status === "available") return <p className="up-status">Folio Note {update?.version} is available.</p>;
  return null;
}

function MainButton() {
  const { status, check, install, restart } = useUpdateStore();
  if (status === "available") {
    return (
      <button className="st-button up-primary" onClick={install}>
        Update
      </button>
    );
  }
  if (status === "ready") {
    return (
      <button className="st-button up-primary" onClick={restart}>
        Restart
      </button>
    );
  }
  const busy = status === "checking" || status === "downloading";
  return (
    <button className="st-button" disabled={busy} onClick={() => check(false)}>
      Check for updates
    </button>
  );
}

export function UpdatePanel() {
  const { status, update, message, installFailed, platform } = useUpdateStore();
  const command = installFailed ? installCommandFor(platform) : null;
  const showNotes = update?.notes && status !== "up-to-date";

  return (
    <div className="up-panel">
      <StatusLine />
      {showNotes && <p className="up-notes">{update.notes}</p>}
      <div className="st-button-row up-buttons">
        <MainButton />
        {update && (
          <button className="st-button" onClick={() => updatesApi.openLink(update.manualDownloadUrl)}>
            {platform?.startsWith("windows") ? "Download installer" : "Download DMG"}
          </button>
        )}
      </div>
      {message && <p className="up-error">{message}</p>}
      {command && (
        <>
          <p className="up-status">Or update from a terminal:</p>
          <CopyBlock text={command} />
        </>
      )}
    </div>
  );
}
