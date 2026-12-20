import { useEffect, useState } from "react";
import { useShortcutsStore } from "../../../stores/shortcuts-store";
import { Group } from "../../settings/rows/group";
import { Row } from "../../settings/rows/row";
import { SwitchRow } from "../../settings/rows/switch-row";
import { ComboKeys } from "../../settings/sections/shortcuts/combo-keys";
import { useComboRecorder } from "../../settings/sections/shortcuts/use-combo-recorder";
import "../../settings/sections/shortcuts/shortcuts.css";
import { CaptureTargetRows } from "./capture-target-rows";
import { useQuickCapture } from "./use-quick-capture";

export function QuickCaptureGroup() {
  const capture = useQuickCapture();
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    useShortcutsStore.getState().setRecording(recording);
    return () => useShortcutsStore.getState().setRecording(false);
  }, [recording]);

  useComboRecorder(recording, (result) => {
    if (result.kind === "wait") return;
    setRecording(false);
    if (result.kind === "combo") void capture.setShortcut(result.combo);
    if (result.kind === "invalid") capture.report(result.reason);
  });

  if (!capture.state) {
    return (
      <Group title="Quick capture">
        <Row label="Quick capture" description="Only works in the Folio Note app." />
      </Group>
    );
  }

  const message = capture.problem || capture.state.error;
  return (
    <Group title="Quick capture" note={message ?? undefined}>
      <SwitchRow
        label="Global shortcut"
        description="Jot a note into your Inbox from anywhere, even when Folio Note is in the background. The tray menu also has Quick capture."
        checked={capture.state.enabled}
        onChange={(value) => void capture.setEnabled(value)}
      />
      <Row label="Shortcut" disabled={!capture.state.enabled}>
        <button
          className={`sc-chip${recording ? " sc-chip-recording" : ""}`}
          disabled={!capture.state.enabled}
          aria-label="Change quick capture shortcut"
          onClick={() => setRecording(!recording)}
          onBlur={() => setRecording(false)}
        >
          {recording ? <span className="sc-chip-prompt">Press new shortcut…</span> : <ComboKeys combo={capture.state.shortcut} />}
        </button>
      </Row>
      <CaptureTargetRows state={capture.state} onChange={capture.setTarget} />
    </Group>
  );
}
