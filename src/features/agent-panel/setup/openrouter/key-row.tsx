import { useId, useState, type FormEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Key01Icon } from "@hugeicons/core-free-icons";
import { maskedKey, type OpenRouterStatus } from "./model/openrouter-view";

interface KeyRowProps {
  status: OpenRouterStatus;
  busy: boolean;
  onSave: (key: string) => void;
  onTest: (key?: string) => void;
  onRemove: () => void;
}

export function KeyRow({ status, busy, onSave, onTest, onRemove }: KeyRowProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const inputId = useId();

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !value.trim()) return;
    onSave(value.trim());
    setValue("");
    setEditing(false);
  }

  if (status.set && !editing) {
    return (
      <div className="ap-key-bar">
        <span className="ap-key-saved">
          <HugeiconsIcon icon={Key01Icon} size={13} strokeWidth={1.8} />
          Key saved <code className="or-key-mask">{maskedKey(status)}</code>
        </span>
        <button type="button" className="ap-setup-btn" disabled={busy} onClick={() => onTest()}>
          Test key
        </button>
        <button type="button" className="ap-setup-btn" disabled={busy} onClick={() => setEditing(true)}>
          Replace
        </button>
        <button type="button" className="ap-setup-btn ap-setup-btn-danger" disabled={busy} onClick={onRemove}>
          Remove
        </button>
      </div>
    );
  }

  return (
    <form className="ap-key-form" onSubmit={onSubmit}>
      <label className="ap-key-label" htmlFor={inputId}>
        OpenRouter API key
      </label>
      <div className="ap-key-row">
        <input
          id={inputId}
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="sk-or-v1-…"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={busy}
        />
        <button type="button" className="ap-setup-btn" disabled={busy || !value.trim()} onClick={() => onTest(value.trim())}>
          Test key
        </button>
        <button type="submit" className="ap-setup-btn ap-setup-btn-primary" disabled={busy || !value.trim()}>
          Save
        </button>
        {status.set && (
          <button type="button" className="ap-setup-btn" disabled={busy} onClick={() => { setValue(""); setEditing(false); }}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
