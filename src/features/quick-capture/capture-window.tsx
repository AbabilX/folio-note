import { useApplySettings } from "../settings/apply/use-apply-settings";
import { useCaptureForm } from "./use-capture-form";
import "./capture-window.css";

export function CaptureWindow() {
  const form = useCaptureForm();
  useApplySettings();

  return (
    <div className="qc">
      <textarea
        ref={form.box}
        className="qc-text"
        placeholder="Write a quick note. It is saved to your capture page."
        value={form.text}
        spellCheck={false}
        disabled={form.saved}
        aria-label="Quick note"
        onChange={(event) => form.setText(event.target.value)}
        onKeyDown={form.onKeyDown}
        onKeyUp={form.onKeyUp}
      />
      <div className="qc-foot">
        {form.problem ? <span className="qc-problem">{form.problem}</span> : <span>Enter saves · Shift+Enter new line · Esc closes</span>}
      </div>
      {form.saved && <div className="qc-saved">Saved</div>}
    </div>
  );
}
