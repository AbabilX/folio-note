import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { LiquidFill } from "../../components/liquid-fill";
import { useShortcutsStore } from "../../stores/shortcuts-store";
import { ComboKeys } from "../settings/sections/shortcuts/combo-keys";
import { useComboRecorder } from "../settings/sections/shortcuts/use-combo-recorder";
import "../settings/sections/shortcuts/shortcuts.css";
import { useQuickCapture } from "./settings/use-quick-capture";

export function OnboardingShortcutStep({ onDone }: { onDone: () => void }) {
  const capture = useQuickCapture();
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (!isTauri()) onDone();
  }, [onDone]);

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

  const problem = capture.problem || capture.state?.error;
  return (
    <div className="onboarding al-onboarding" role="dialog" aria-modal="true" aria-label="Quick note shortcut">
      <div className="onboarding-card">
        <h1 className="onboarding-title">Quick note shortcut</h1>
        <p className="onboarding-hint">
          Press this from anywhere, even when Folio Note is in the background, to jot a note into your Inbox. Keep it, or press a new combination to change it.
        </p>
        {capture.state ? (
          <button
            type="button"
            className={`sc-chip${recording ? " sc-chip-recording" : ""}`}
            aria-label="Change quick note shortcut"
            onClick={() => setRecording(!recording)}
            onBlur={() => setRecording(false)}
          >
            {recording ? <span className="sc-chip-prompt">Press new shortcut…</span> : <ComboKeys combo={capture.state.shortcut} />}
          </button>
        ) : (
          <LiquidFill size="xs" label="Loading the shortcut" />
        )}
        {problem && <p className="onboarding-problem" role="alert">{problem}</p>}
        <button type="button" className="onboarding-continue" onClick={onDone}>
          Continue
        </button>
      </div>
    </div>
  );
}
